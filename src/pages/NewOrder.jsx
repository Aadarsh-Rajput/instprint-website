import { useEffect, useMemo, useState } from 'react';
import { addItem, listItems, uploadDocument, backendMode } from '../services/store.js';
import { calculatePrice, formatRupees, makeOrderCode, makeOtp } from '../utils/pricing.js';
import { scanPdf } from '../utils/pdfScan.js';

export default function NewOrder() {
  const [shops, setShops] = useState([]);
  const [shopId, setShopId] = useState('');
  const [file, setFile] = useState(null);
  const [pages, setPages] = useState(0);
  const [colourPages, setColourPages] = useState(0);
  const [scanNote, setScanNote] = useState('');
  const [copies, setCopies] = useState(1);
  const [duplex, setDuplex] = useState(false);
  const [paper, setPaper] = useState('A4');
  const [options, setOptions] = useState({ binding: false, lamination: false, staple: false });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [placed, setPlaced] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listItems('shops').then((items) => {
      setShops(items);
      if (items[0]) setShopId(items[0].id);
    });
  }, []);

  const shop = shops.find((s) => s.id === shopId);
  const price = useMemo(() => {
    if (!shop || !pages) return null;
    return calculatePrice({ pages, colourPages, copies, options, rates: shop.rates });
  }, [shop, pages, colourPages, copies, options]);

  async function handleFile(event) {
    const selected = event.target.files[0];
    if (!selected) return;
    setFile(selected);
    setError('');
    if (selected.type === 'application/pdf') {
      setScanNote('Scanning pages…');
      try {
        const result = await scanPdf(selected);
        setPages(result.pages);
        setColourPages(result.colourPageNumbers.length);
        setScanNote(
          `${result.pages} pages found. Colour pages: ${
            result.colourPageNumbers.length ? result.colourPageNumbers.join(', ') : 'none'
          }. You can correct the counts below.`,
        );
      } catch {
        setScanNote('Could not scan this PDF automatically. Enter page counts manually.');
      }
    } else {
      setPages(1);
      setColourPages(1);
      setScanNote('Photo added as 1 colour page. Adjust below if needed.');
    }
  }

  async function placeOrder(event) {
    event.preventDefault();
    if (!shop || !file || !pages) {
      setError('Choose a shop, add your file and confirm the page count.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const code = makeOrderCode();
      const otp = makeOtp();
      const fileUrl = await uploadDocument(file, code);
      const order = await addItem('orders', {
        code, otp, shopId: shop.id, shopName: shop.name,
        customerName: name, phone, fileName: file.name, fileUrl,
        pages, colourPages, copies, duplex, paper, options,
        total: price.total, status: 'Placed',
      });
      setPlaced(order);
    } catch (err) {
      setError(`Could not place the order: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  if (placed) {
    return (
      <main className="section narrow">
        <div className="card success">
          <h1>Order placed</h1>
          <p>Your order code is <strong>{placed.code}</strong>.</p>
          <p>Show this pickup OTP at {placed.shopName} when the order is ready:</p>
          <p className="otp">{placed.otp}</p>
          <p>Total to pay at the shop: <strong>{formatRupees(placed.total)}</strong></p>
          <p className="muted">Track it any time from the Track page with your order code and phone number.</p>
          {backendMode === 'local' && (
            <p className="muted">Local mode: this order is saved only in this browser until Firebase is connected.</p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="section narrow">
      <h1>New print order</h1>
      <form onSubmit={placeOrder} className="form">
        <label>
          Print shop
          <select value={shopId} onChange={(e) => setShopId(e.target.value)} required>
            {shops.length === 0 && <option value="">No shops yet — add one on the Shops page</option>}
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — B/W {formatRupees(s.rates.bw)}, colour {formatRupees(s.rates.colour)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Your file (PDF or photo)
          <input type="file" accept="application/pdf,image/*" onChange={handleFile} required />
        </label>
        {scanNote && <p className="muted">{scanNote}</p>}

        <div className="form-row">
          <label>Total pages
            <input type="number" min="1" value={pages || ''} onChange={(e) => setPages(Number(e.target.value))} required />
          </label>
          <label>Colour pages
            <input type="number" min="0" max={pages || undefined} value={colourPages} onChange={(e) => setColourPages(Number(e.target.value))} />
          </label>
          <label>Copies
            <input type="number" min="1" value={copies} onChange={(e) => setCopies(Number(e.target.value))} />
          </label>
        </div>

        <div className="form-row">
          <label>Paper size
            <select value={paper} onChange={(e) => setPaper(e.target.value)}>
              <option>A4</option><option>A3</option><option>Legal</option>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={duplex} onChange={(e) => setDuplex(e.target.checked)} />
            Double-sided printing
          </label>
        </div>

        <fieldset>
          <legend>Finishing</legend>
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
        </fieldset>

        <div className="form-row">
          <label>Your name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>Phone number
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" required />
          </label>
        </div>

        {price && (
          <div className="price-box">
            <p>{price.bwPages} B/W pages + {price.colourPages} colour pages, {copies} {copies === 1 ? 'copy' : 'copies'}</p>
            <p className="price-total">Total: {formatRupees(price.total)}</p>
          </div>
        )}
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
      </form>
    </main>
  );
}
