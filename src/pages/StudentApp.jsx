// Student surface: Home · Print · Orders · Profile.
// The ONLY ordering flow in the product lives here (Print tab).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppBar, BottomNav, EmptyNote, Icon, Segmented, StatusPill, Stepper } from '../components/app-ui.jsx';
import { showToast } from '../components/Toast.jsx';
import { STATIONERY } from '../data/catalogue.js';
import { addItem, uploadDocument } from '../services/store.js';
import {
  DEMO_SHOP, DEMO_STUDENT, clearSession, getOrderExtras, getSession, getShopState,
  listDemoOrders, onDemoChange, saveOrderExtras, setSession,
} from '../services/demo.js';
import { calculatePrice, formatRupees, makeOrderCode, makeOtp } from '../utils/pricing.js';
import { sanitizeFileName, validateUploadFile } from '../utils/security.js';
// pdf.js loads lazily on first PDF pick, keeping first paint light.

const TABS = [['home', 'Home', 'home'], ['print', 'Print', 'printer'], ['orders', 'Orders', 'receipt'], ['profile', 'Profile', 'user']];

function useOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setOrders(await listDemoOrders()); setError(''); }
    catch { setError('Could not load orders. Check connection.'); }
  }, []);
  useEffect(() => {
    load();
    const id = setInterval(load, 4000); // live status sync with vendor
    const off = onDemoChange(load);
    return () => { clearInterval(id); off(); };
  }, [load]);
  return { orders, error, reload: load };
}

function OrderCard({ order, extras }) {
  const lines = extras?.stationery || [];
  return (
    <article className="order-card">
      <div className="order-card-head">
        <strong>{order.fileName || 'Print order'}</strong>
        <StatusPill status={order.status} />
      </div>
      <p className="order-meta">
        {order.pages} pages · {order.colourPages} colour · {order.copies} {order.copies === 1 ? 'copy' : 'copies'} · {order.paper}
        {order.duplex ? ' · Back-to-back' : ' · Single side'}
      </p>
      {lines.length > 0 && (
        <p className="order-meta">+ {lines.map((l) => `${l.qty} × ${l.label}`).join(', ')}</p>
      )}
      <div className="order-card-foot">
        <span className="order-code">{order.code}</span>
        <strong>{formatRupees(order.total)}</strong>
      </div>
      {order.status === 'Ready' && (
        <div className="otp-banner">
          <Icon name="key" size={20} />
          <span>Show at counter</span>
          <strong aria-label={`Pickup OTP ${order.otp}`}>{order.otp}</strong>
        </div>
      )}
      {order.status !== 'Collected' && order.status !== 'Ready' && (
        <p className="order-meta">Pickup OTP appears here when Ready.</p>
      )}
    </article>
  );
}

function PrintFlow({ shop, rates, open, onPlaced }) {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  const [pages, setPages] = useState(12);
  const [colour, setColour] = useState(0);
  const [copies, setCopies] = useState(1);
  const [sides, setSides] = useState('single');
  const [paper, setPaper] = useState('A4');
  const [finish, setFinish] = useState('staple');
  const [cart, setCart] = useState({}); // "itemId:variantId" -> qty
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scanNote, setScanNote] = useState('');
  const fileRef = useRef(null);

  const overrides = getShopState().overrides;
  const variantPrice = (item, v) => overrides[`${item.id}:${v.id}`]?.price ?? v.price;
  const variantInStock = (item, v) => overrides[`${item.id}:${v.id}`]?.inStock !== false;

  const price = useMemo(() => calculatePrice({
    pages, colourPages: colour, copies,
    options: { binding: finish === 'spiral', lamination: finish === 'lamination', staple: finish === 'staple' },
    rates: {
      ...rates,
      bw: (sides === 'duplex' ? Math.min(rates.bw, 1.5) : rates.bw) * (paper === 'A3' ? 2 : 1),
      colour: rates.colour * (paper === 'A3' ? 2 : 1),
    },
  }), [pages, colour, copies, finish, rates, sides, paper]);

  const cartLines = STATIONERY.flatMap((item) => item.variants
    .filter((v) => cart[`${item.id}:${v.id}`] > 0)
    .map((v) => ({ item, variant: v, qty: cart[`${item.id}:${v.id}`], price: variantPrice(item, v) })));
  const stationeryTotal = cartLines.reduce((s, l) => s + l.qty * l.price, 0);
  const total = price.total + stationeryTotal;

  async function pickFile(f) {
    setError('');
    if (!f) return;
    const check = validateUploadFile(f);
    if (!check.ok) { setError(check.error || 'That file type is not supported.'); return; }
    setFile(f);
    setScanNote('Reading file…');
    try {
      if (/pdf$/i.test(f.name) || f.type === 'application/pdf') {
        const { scanPdf } = await import('../utils/pdfScan.js');
        const scan = await scanPdf(f);
        if (scan?.pages) {
          const colourCount = scan.colourPageNumbers?.length || 0;
          setPages(Math.min(10000, scan.pages));
          setColour(Math.min(colourCount, scan.pages));
          setScanNote(`${scan.pages} pages · ${colourCount} colour detected. Adjust if needed.`);
          return;
        }
      }
      if (/^image\//.test(f.type)) { setPages(1); setColour(1); setScanNote('Photo added as 1 colour page.'); return; }
      setScanNote('File added. Set page counts below.');
    } catch { setScanNote('File added. Set page counts below.'); }
  }

  async function placeOrder() {
    if (!file || busy) return;
    setBusy(true); setError('');
    try {
      const code = makeOrderCode();
      const otp = makeOtp();
      const uploaded = await uploadDocument(file);
      await addItem('orders', {
        code, otp, shopId: shop.id, shopName: shop.name,
        shopClosedAtOrder: !open, shopOpensAt: shop.opensAt,
        customerName: DEMO_STUDENT.name, phone: DEMO_STUDENT.phone,
        fileName: sanitizeFileName(file.name),
        fileUrl: uploaded.fileUrl, fileDataUrl: uploaded.fileDataUrl, fileStored: uploaded.fileStored,
        pages: price.pages, colourPages: price.colourPages, copies: price.copies,
        duplex: sides === 'duplex', paper,
        options: { binding: finish === 'spiral', lamination: finish === 'lamination', staple: finish === 'staple' },
        total, status: 'Placed',
      });
      saveOrderExtras(code, {
        stationery: cartLines.map((l) => ({ label: l.variant.label, qty: l.qty, price: l.price })),
        finish, stationeryTotal, printTotal: price.total,
      });
      showToast('Order placed. Shop has it now.');
      onPlaced();
    } catch (err) {
      setError(`Could not place order: ${err?.message || 'try again.'}`);
    } finally { setBusy(false); }
  }

  const setQty = (key, qty) => setCart((c) => ({ ...c, [key]: Math.max(0, Math.min(20, qty)) }));

  return (
    <div className="flow">
      <ol className="flow-steps" aria-label="Order steps">
        {['File', 'Settings', 'Stationery', 'Review'].map((label, i) => (
          <li key={label} className={step === i + 1 ? 'active' : step > i + 1 ? 'done' : ''}>
            <span>{step > i + 1 ? '✓' : i + 1}</span>{label}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <section className="card">
          <h2>Your file</h2>
          <button type="button" className="dropzone" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={26} />
            <strong>{file ? sanitizeFileName(file.name) : 'Add PDF, Word or photo'}</strong>
            <small>{file ? 'Tap to change' : 'Max 25 MB'}</small>
          </button>
          <input ref={fileRef} type="file" hidden accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            onChange={(e) => pickFile(e.target.files?.[0])} />
          {scanNote && <p className="note" role="status">{scanNote}</p>}
          <Stepper label="Total pages" value={pages} min={1} max={10000}
            onChange={(v) => { setPages(v); setColour((c) => Math.min(c, v)); }} />
          <Stepper label="Colour pages" value={colour} min={0} max={pages} onChange={setColour} />
        </section>
      )}

      {step === 2 && (
        <section className="card">
          <h2>Print settings</h2>
          <Stepper label="Copies" value={copies} min={1} max={100} onChange={setCopies} />
          <Segmented label="Sides" value={sides} onChange={setSides}
            options={[['single', 'Single side'], ['duplex', 'Back-to-back']]} />
          <Segmented label="Paper" value={paper} onChange={setPaper} options={[['A4', 'A4'], ['A3', 'A3']]} />
          <Segmented label="Finish" value={finish} onChange={setFinish}
            options={[['none', 'None'], ['staple', 'Staple · Free'], ['spiral', `Spiral · ${formatRupees(rates.binding)}`], ['lamination', `Lamination · ${formatRupees(rates.lamination)}`]]} />
          <p className="note">B/W {formatRupees(rates.bw)}/page · Colour {formatRupees(rates.colour)}/page · Staple &amp; punching free</p>
        </section>
      )}

      {step === 3 && (
        <section className="card">
          <h2>Add stationery <small className="h2-sub">optional</small></h2>
          <div className="stationery-list">
            {STATIONERY.map((item) => {
              const first = item.variants.find((v) => variantInStock(item, v));
              const inCart = item.variants.reduce((s, v) => s + (cart[`${item.id}:${v.id}`] || 0), 0);
              return (
                <details key={item.id} className="stationery-item">
                  <summary>
                    <span><strong>{item.name}</strong><small>{first ? `from ${formatRupees(variantPrice(item, first))}` : 'Out of stock'}</small></span>
                    {inCart > 0 && <span className="cart-count">{inCart} added</span>}
                  </summary>
                  <ul>
                    {item.variants.map((v) => {
                      const key = `${item.id}:${v.id}`;
                      const qty = cart[key] || 0;
                      const inStock = variantInStock(item, v);
                      return (
                        <li key={v.id} className={inStock ? '' : 'out'}>
                          <span className="variant-name">
                            {v.dot && <i className="dot" style={{ background: v.dot }} />}
                            <span><strong>{v.label}</strong>{v.sub && <small>{v.sub}</small>}</span>
                          </span>
                          <strong>{formatRupees(variantPrice(item, v))}</strong>
                          {inStock ? (
                            <span className="mini-stepper">
                              <button type="button" aria-label={`Remove ${v.label}`} disabled={!qty} onClick={() => setQty(key, qty - 1)}>−</button>
                              <output>{qty}</output>
                              <button type="button" aria-label={`Add ${v.label}`} onClick={() => setQty(key, qty + 1)}>+</button>
                            </span>
                          ) : <small>Out</small>}
                        </li>
                      );
                    })}
                  </ul>
                </details>
              );
            })}
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="card review">
          <h2>Review</h2>
          <dl>
            <div><dt>Shop</dt><dd>{shop.name}</dd></div>
            <div><dt>File</dt><dd>{file ? sanitizeFileName(file.name) : '—'}</dd></div>
            <div><dt>Print</dt><dd>{pages} pages · {colour} colour · {copies} {copies === 1 ? 'copy' : 'copies'}</dd></div>
            <div><dt>Print total</dt><dd>{formatRupees(price.total)}</dd></div>
            {stationeryTotal > 0 && <div><dt>Stationery</dt><dd>{formatRupees(stationeryTotal)}</dd></div>}
            <div className="review-total"><dt>Pay at pickup</dt><dd>{formatRupees(total)}</dd></div>
          </dl>
          {!open && <p className="note warn">Shop is closed now. Order will wait until it opens.</p>}
          <p className="note">Demo: no online payment. Pay at the counter when you collect.</p>
        </section>
      )}

      {error && <p className="error" role="alert">{error}</p>}

      <div className="sticky-cta">
        {step > 1 && <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>Back</button>}
        {step < 4 ? (
          <button type="button" className="btn btn-gold grow" disabled={step === 1 && !file}
            onClick={() => setStep(step + 1)}>
            {step === 1 && !file ? 'Add a file first' : `Continue · ${formatRupees(total)}`}
          </button>
        ) : (
          <button type="button" className="btn btn-gold grow" disabled={busy || !file} onClick={placeOrder}>
            {busy ? 'Placing…' : `Place order · ${formatRupees(total)}`}
          </button>
        )}
      </div>
    </div>
  );
}

export default function StudentApp({ tab, go }) {
  const [session, setLocalSession] = useState(getSession);
  const { orders, error, reload } = useOrders();
  const [shopState, setShopState] = useState(getShopState);
  useEffect(() => onDemoChange(() => { setShopState(getShopState()); setLocalSession(getSession()); }), []);

  const extras = getOrderExtras();
  const active = orders.filter((o) => o.status !== 'Collected');
  const readyCount = orders.filter((o) => o.status === 'Ready').length;
  const shop = DEMO_SHOP;

  if (!session || session.role !== 'student') {
    return (
      <main className="login-screen">
        <div className="login-card">
          <span className="login-icon"><Icon name="printer" size={28} /></span>
          <h1>Student login</h1>
          <p>Print, track and collect with an OTP.</p>
          <button type="button" className="btn btn-gold btn-block"
            onClick={() => { setSession('student'); setLocalSession(getSession()); }}>
            Enter as student · Demo
          </button>
          <small>Demo login for presentation. Real phone OTP login at launch.</small>
          <button type="button" className="text-btn" onClick={() => go('#/')}>Back to home</button>
        </div>
      </main>
    );
  }

  const select = (id) => go(id === 'home' ? '#/app' : `#/app/${id}`);

  return (
    <div className="app-shell">
      <AppBar title="Student" sub={shop.name} />
      <main className="app-main">
        {error && <p className="error" role="alert">{error}</p>}

        {tab === 'home' && (
          <>
            <section className="welcome">
              <p>Namaste,</p>
              <h1>Print without<br />the queue.</h1>
              <button type="button" className="btn btn-gold" onClick={() => select('print')}>
                Start printing <Icon name="arrow" size={18} />
              </button>
            </section>
            {active.length > 0 && (
              <section>
                <h2 className="section-title">Active order</h2>
                <OrderCard order={active[0]} extras={extras[active[0].code]} />
              </section>
            )}
            <section className="card shop-card">
              <div className="shop-card-head">
                <span className="shop-avatar"><Icon name="shop" /></span>
                <div><strong>{shop.name}</strong><small>{shop.location}</small></div>
                <span className={shopState.open ? 'open-pill' : 'open-pill closed'}>{shopState.open ? 'Open' : 'Closed'}</span>
              </div>
              <p className="order-meta">B/W {formatRupees(shopState.rates.bw)}/page · Colour {formatRupees(shopState.rates.colour)}/page · Binding {formatRupees(shopState.rates.binding)}</p>
              <button type="button" className="btn btn-dark btn-block" onClick={() => select('print')}>Print here</button>
            </section>
          </>
        )}

        {tab === 'print' && (
          <PrintFlow shop={shop} rates={shopState.rates} open={shopState.open}
            onPlaced={() => { reload(); select('orders'); }} />
        )}

        {tab === 'orders' && (
          <>
            <h1 className="page-title">Orders</h1>
            {orders.length === 0
              ? <EmptyNote title="No orders yet" text="Your first print will appear here." />
              : orders.map((o) => <OrderCard key={o.id} order={o} extras={extras[o.code]} />)}
          </>
        )}

        {tab === 'profile' && (
          <>
            <h1 className="page-title">Profile</h1>
            <section className="card profile-card">
              <span className="profile-avatar">A</span>
              <div><strong>{DEMO_STUDENT.name}</strong><small>+91 {DEMO_STUDENT.phone} · Demo account</small></div>
            </section>
            <section className="card menu-list">
              <button type="button" onClick={() => select('orders')}><Icon name="receipt" size={20} /> My orders</button>
              <button type="button" onClick={() => { setSession('vendor'); go('#/partner'); }}><Icon name="shop" size={20} /> Switch to vendor demo</button>
              <button type="button" onClick={() => { clearSession(); go('#/'); }}><Icon name="logout" size={20} /> Log out</button>
            </section>
            <p className="note center">Demo login. Real account uses phone OTP + secure role.</p>
          </>
        )}
      </main>
      <BottomNav tabs={TABS} active={tab} onSelect={select} badges={{ orders: readyCount }} />
    </div>
  );
}
