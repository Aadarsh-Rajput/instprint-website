import { useEffect, useMemo, useRef, useState } from 'react';
import { addItem, listItems, uploadDocument, backendMode } from '../services/store.js';
import {
  calculatePrice, formatHour, formatRupees, isShopOpenNow, makeOrderCode, makeOtp, shopHours,
} from '../utils/pricing.js';
import { handlePhonePaste, normalizeIndianMobile, PHONE_ERROR, sanitizePhoneInput } from '../utils/validate.js';
import { sanitizeFileName, validateUploadFile } from '../utils/security.js';
import { importWithRetry } from '../utils/chunkRecovery.js';

// Smoothly tweens the displayed total when print options change.
function AnimatedTotal({ value }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current; const to = value; prev.current = value;
    if (from === to) { setShown(to); return undefined; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(to); return undefined; }
    let raf; const start = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - start) / 380);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(from + (to - from) * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{formatRupees(shown)}</>;
}

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

// One-time order-placed animation: a printed page slides out of the
// printer slot, gold lines appear, then a gold tick draws in its circle.
// Pure CSS transform/opacity + stroke draw; static under reduced motion.
function SuccessVisual() {
  return (
    <div className="success-visual" aria-hidden="true">
      <svg viewBox="0 0 120 104">
        <path d="M38 34V14h44v20" fill="none" stroke="#1c1917" strokeWidth="4" strokeLinejoin="round" />
        <rect x="22" y="34" width="76" height="22" rx="7" fill="#1c1917" />
        <circle className="success-dot" cx="88" cy="42" r="3" fill="#d9a441" />
        <g className="success-sheet">
          <rect x="36" y="50" width="48" height="42" rx="3" fill="#ffffff" stroke="#d9a441" strokeWidth="2.5" />
          <path className="success-line line-1" d="M44 62h32" stroke="#d9a441" strokeWidth="3" strokeLinecap="round" />
          <path className="success-line line-2" d="M44 71h24" stroke="#d6d3d1" strokeWidth="3" strokeLinecap="round" />
          <path className="success-line line-3" d="M44 80h28" stroke="#d6d3d1" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="success-tick">
          <circle className="success-tick-ring" cx="92" cy="78" r="15" fill="#1c1917" stroke="#d9a441" strokeWidth="2.5" />
          <path className="success-tick-mark" d="m84.5 78.5 5 5L99.5 73" fill="none" stroke="#d9a441" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}

export default function NewOrder({ routeParams }) {
  const preselectedShopId = routeParams?.get('shop') || '';
  const [shops, setShops] = useState([]);
  const [shopsState, setShopsState] = useState('loading'); // loading | ready | error
  const [shopId, setShopId] = useState('');
  const [file, setFile] = useState(null);
  // Page counts are kept as text so the field can be blank or hold an
  // invalid value that we explain, instead of silently snapping to 0.
  const [pages, setPages] = useState('');
  const [colourPages, setColourPages] = useState('');
  const [copies, setCopies] = useState('1');
  const [scanNote, setScanNote] = useState('');
  const [scanning, setScanning] = useState(false);
  const [duplex, setDuplex] = useState(false);
  const [paper, setPaper] = useState('');
  const [options, setOptions] = useState({ binding: false, lamination: false, staple: false });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [placed, setPlaced] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [dragging, setDragging] = useState(false);
  const scanToken = useRef(0);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    listItems('shops')
      .then((items) => {
        if (cancelled) return;
        setShops(items);
        setShopsState('ready');
        const preselected = items.find((s) => s.id === preselectedShopId);
        setShopId((current) =>
          items.some((s) => s.id === current) ? current : (preselected?.id || items[0]?.id || ''));
      })
      .catch(() => {
        if (!cancelled) setShopsState('error');
      });
    return () => { cancelled = true; };
  }, [preselectedShopId]);

  const shop = shops.find((s) => s.id === shopId);
  const shopClosed = Boolean(shop) && !isShopOpenNow(shop, now);
  const closedWarning = shopClosed
    ? `This shop is closed now${shopHours(shop) ? ` · opens ${formatHour(shopHours(shop).opensAt)}` : ''}. Your order will be queued for when it opens.`
    : '';
  const pagesNum = Number(pages);
  const colourNum = colourPages === '' ? 0 : Number(colourPages);
  const copiesNum = Number(copies);

  const pagesError =
    pages === ''
      ? (submitted ? 'Enter the total number of pages (at least 1).' : '')
      : (!Number.isInteger(pagesNum) || pagesNum < 1
        ? 'Total pages must be at least 1.'
        : '');
  const colourError =
    colourPages !== '' && (!Number.isInteger(colourNum) || colourNum < 0)
      ? 'Colour pages cannot be negative.'
      : (Number.isInteger(pagesNum) && pagesNum >= 1 && colourNum > pagesNum
        ? `Colour pages cannot be more than total pages (${pagesNum}). Please correct it.`
        : '');
  const copiesError =
    copies === '' || !Number.isInteger(copiesNum) || copiesNum < 1
      ? 'Copies must be at least 1.'
      : '';
  const paperError = submitted && !paper ? 'Select a paper size.' : '';
  const phoneError =
    (phone !== '' || submitted) && !normalizeIndianMobile(phone) ? PHONE_ERROR : '';

  // Price is always computed with clamped values, so the summary can never
  // charge for colour pages beyond the total, or for zero copies.
  const price = useMemo(() => {
    if (!shop) return null;
    return calculatePrice({
      pages: Number.isFinite(pagesNum) ? pagesNum : 0,
      colourPages: Number.isFinite(colourNum) ? colourNum : 0,
      copies: Number.isFinite(copiesNum) ? copiesNum : 1,
      options,
      rates: shop.rates,
    });
  }, [shop, pagesNum, colourNum, copiesNum, options]);

  async function handleFile(event) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    const token = ++scanToken.current;
    setError('');
    const checked = validateUploadFile(selected, MAX_FILE_BYTES);
    if (!checked.ok) {
      setFile(null);
      event.target.value = '';
      setScanNote('');
      setError(checked.error);
      return;
    }
    const { isPdf, isImage } = checked;
    setFile(selected);
    if (isPdf) {
      setScanning(true);
      setScanNote('Scanning colour pages…');
      try {
        // PDF.js loads only when a PDF is actually chosen. Retry a stale
        // chunk, but never auto-reload: the chosen file would be lost.
        const { scanPdf } = await importWithRetry(
          () => import('../utils/pdfScan.js'), 'pdf-scan', { allowReload: false },
        );
        const result = await scanPdf(selected);
        if (scanToken.current !== token) return; // a newer file replaced this one
        if (!result.pages || result.pages < 1) throw new Error('no pages');
        // One detected count drives the field, the price and this message,
        // so they can never disagree. (Previously the message listed page
        // numbers — "Colour pages: 2" meant page 2, while the field held
        // the count 1, which read as a contradiction.)
        const colourCount = result.colourPageNumbers.length;
        setPages(String(result.pages));
        setColourPages(String(colourCount));
        setScanNote(
          `${result.pages} pages found. ${colourCount} colour ${
            colourCount === 1 ? 'page' : 'pages'
          }${colourCount ? ` (page${colourCount === 1 ? '' : 's'} ${result.colourPageNumbers.join(', ')})` : ''}` +
          ` and ${result.pages - colourCount} black-and-white. You can correct the counts below.`,
        );
      } catch {
        if (scanToken.current !== token) return;
        setScanNote(
          'We could not scan this PDF automatically (it may be protected or damaged). ' +
          'Please enter the total and colour page counts manually below — your order can still be placed.',
        );
      } finally {
        if (scanToken.current === token) setScanning(false);
      }
    } else if (isImage) {
      setPages('1');
      setColourPages('1');
      setScanNote('Photo added as 1 colour page. Adjust below if needed.');
    } else {
      setPages('');
      setColourPages('0');
      setScanNote('Word file added. Please enter the total and colour page counts below.');
    }
  }

  async function placeOrder(event) {
    event.preventDefault();
    setSubmitted(true);
    const mobile = normalizeIndianMobile(phone);
    if (!shop) { setError('Choose a print shop first.'); return; }
    if (!file) { setError('Add your PDF or photo file.'); return; }
    if (pagesError || pages === '') { setError('Please fix the total page count.'); return; }
    if (colourError) { setError('Please fix the colour page count.'); return; }
    if (copiesError) { setError('Please fix the number of copies.'); return; }
    if (!paper) { setError('Select a paper size.'); return; }
    if (!mobile) { setError(PHONE_ERROR); return; }
    if (busy || scanning) return;
    setBusy(true);
    setError('');
    try {
      const code = makeOrderCode();
      const otp = makeOtp();
      const uploaded = await uploadDocument(file, code);
      const order = await addItem('orders', {
        code, otp, shopId: shop.id, shopName: shop.name,
        shopClosedAtOrder: shopClosed,
        shopOpensAt: shopHours(shop)?.opensAt ?? null,
        customerName: name.trim().slice(0, 80), phone: mobile, fileName: sanitizeFileName(file.name),
        fileUrl: uploaded.fileUrl, fileDataUrl: uploaded.fileDataUrl,
        fileStored: uploaded.fileStored,
        pages: price.pages, colourPages: price.colourPages, copies: price.copies,
        duplex, paper, options,
        total: price.total, status: 'Placed',
      });
      setPlaced(order);
    } catch (err) {
      setError(`Could not place the order: ${err?.message || 'please try again.'}`);
    } finally {
      setBusy(false);
    }
  }

  if (placed) {
    return (
      <main className="section narrow">
        <div className="card success">
          <SuccessVisual />
          <h1>Order placed</h1>
          <p>Your order code is <strong>{placed.code}</strong>.</p>
          <p>Show this pickup OTP at {placed.shopName} when the order is ready:</p>
          <p className="otp" aria-label={`Pickup OTP ${placed.otp}`}>{String(placed.otp).split('').map((d, i) => <span key={i} className="otp-digit" style={{ animationDelay: `${750 + i * 110}ms` }}>{d}</span>)}</p>
          <p>Total to pay at the shop: <strong>{formatRupees(placed.total)}</strong></p>
          {placed.shopClosedAtOrder && (
            <p className="warning">
              This shop is closed now
              {placed.shopOpensAt != null ? ` · opens ${formatHour(placed.shopOpensAt)}` : ''}.
              Your order will be queued for when it opens.
            </p>
          )}
          {placed.fileName && !placed.fileStored && (
            <p className="warning">
              Your file was too large to send with the order on the free plan.
              Please carry the file on your phone and share it at the shop counter.
            </p>
          )}
          <p className="muted">Track it any time from the Track page with your order code and phone number.</p>
          {backendMode === 'local' && (
            <p className="muted">Preview on this device: this order is saved only in this browser until live sync is connected, so the shop cannot see it from another device yet.</p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="section narrow">
      <h1>New print order</h1>
      <ol className="order-steps" aria-label="Order progress">
        <li className={file ? 'done' : 'current'} aria-current={!file ? 'step' : undefined}>1 · Add file</li>
        <li className={file && pages ? 'done' : file ? 'current' : ''} aria-current={file && !pages ? 'step' : undefined}>2 · Check price</li>
        <li className={file && pages ? 'current' : ''} aria-current={file && pages ? 'step' : undefined}>3 · Place order</li>
      </ol>
      <p className="trust-note">Pay at the shop. Collect only with your 6-digit pickup OTP — do not share it before pickup.</p>
      <form onSubmit={placeOrder} className="form" noValidate>
        <label>
          Print shop
          <select value={shopId} onChange={(e) => setShopId(e.target.value)} required>
            {shopsState === 'loading' && <option value="">Loading shops…</option>}
            {shopsState === 'error' && <option value="">Could not load shops — please reload</option>}
            {shopsState === 'ready' && shops.length === 0 && (
              <option value="">No shops yet — add one on the Shops page</option>
            )}
            {shops.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
        {shop && (
          <p className="shop-rates-line">
            B/W {formatRupees(shop.rates.bw)} · Colour {formatRupees(shop.rates.colour)} ·
            Binding {formatRupees(shop.rates.binding)} · Lamination {formatRupees(shop.rates.lamination)}
          </p>
        )}
        {closedWarning && <p className="warning">{closedWarning}</p>}

        <label className={dragging ? 'upload-box dragging' : 'upload-box'} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile({ target: { files: e.dataTransfer.files } }); }}>
          <strong>{file ? 'Change file' : 'Drop your file here, or choose a PDF, Word file or photo'}</strong>
          {file
            ? <span className="upload-file-name">{sanitizeFileName(file.name)}</span>
            : <span className="hint">Assignment, notes or project report · PDF, DOC, DOCX, JPG or PNG · up to 25 MB</span>}
          <input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg" onChange={handleFile} required />
        </label>
        {scanning ? (
          <div className="scan-visual" role="status" aria-live="polite">
            <span className="scan-page" aria-hidden="true">
              <i /><i /><i /><i />
              <span className="scan-beam" />
            </span>
            <span className="scan-label">
              Scanning colour pages<span className="scan-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>
            </span>
          </div>
        ) : (
          scanNote && <p className="muted">{scanNote}</p>
        )}

        <div className="form-row cols-3">
          <label>Total pages
            <input
              type="number" min="1" step="1" inputMode="numeric"
              value={pages} onChange={(e) => setPages(e.target.value)}
              aria-invalid={Boolean(pagesError)} required
            />
            {pagesError && <span className="field-error" role="alert">{pagesError}</span>}
          </label>
          <label>Colour pages
            <input
              type="number" min="0" step="1" inputMode="numeric"
              max={pagesNum >= 1 ? pagesNum : undefined}
              value={colourPages} onChange={(e) => setColourPages(e.target.value)}
              aria-invalid={Boolean(colourError)}
            />
            {colourError && <span className="field-error" role="alert">{colourError}</span>}
          </label>
          <label>Copies
            <input
              type="number" min="1" step="1" inputMode="numeric"
              value={copies} onChange={(e) => setCopies(e.target.value)}
              aria-invalid={Boolean(copiesError)} required
            />
            {copiesError && <span className="field-error" role="alert">{copiesError}</span>}
          </label>
        </div>

        <div className="form-row cols-2">
          <label>Paper size
            <select value={paper} onChange={(e) => setPaper(e.target.value)} required aria-invalid={Boolean(paperError)}>
              <option value="" disabled>Select paper size</option>
              <option value="A4">A4 (210×297mm)</option>
              <option value="A3">A3 (297×420mm)</option>
            </select>
            {paperError && <span className="field-error" role="alert">{paperError}</span>}
          </label>
          <label className="check">
            <input type="checkbox" checked={duplex} onChange={(e) => setDuplex(e.target.checked)} />
            Double-sided printing
          </label>
        </div>

        <fieldset className="finishing">
          <legend>Finishing</legend>
          <div className="finishing-options">
            {['binding', 'lamination', 'staple'].map((key) => (
              <label className="check" key={key}>
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={(e) => setOptions({ ...options, [key]: e.target.checked })}
                />
                {key[0].toUpperCase() + key.slice(1)}
                {shop ? ` (${formatRupees(shop.rates[key])})` : ''}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="form-row cols-2">
          <label>Your name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength="80" autoComplete="name" required />
          </label>
          <label>Phone number
            <input
              type="tel"
              value={phone} onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
              onPaste={(e) => handlePhonePaste(e, setPhone)}
              inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="9876543210"
              aria-invalid={Boolean(phoneError)} required
            />
            {phoneError && <span className="field-error" role="alert">{phoneError}</span>}
          </label>
        </div>

        <div className="price-box" aria-live="polite">
          {!shop && <p>Select a print shop to see the price.</p>}
          {shop && price && price.pages < 1 && (
            <p>Add your file or enter the total page count to see the exact price.</p>
          )}
          {shop && price && price.pages >= 1 && (
            <>
              <p>
                {price.bwPages} B/W pages + {price.colourPages} colour pages,{' '}
                {price.copies} {price.copies === 1 ? 'copy' : 'copies'}
                {colourError ? ' (colour pages capped at the total until corrected)' : ''}
                {copiesError ? ' (counted as 1 copy until corrected)' : ''}
              </p>
              <p className="price-total">Total: <AnimatedTotal value={price.total} /></p>
            </>
          )}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary order-submit" disabled={busy || scanning} aria-busy={busy || scanning}>
          {busy ? 'Placing order…' : scanning ? 'Scanning file…' : 'Place order'}
        </button>
      </form>
    </main>
  );
}
