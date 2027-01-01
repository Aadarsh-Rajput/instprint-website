import { useCallback, useEffect, useRef, useState } from 'react';
import { addItem, listItems } from '../services/store.js';
import { formatHour, formatRupees, isShopOpenNow, shopHours } from '../utils/pricing.js';
import { handlePhonePaste, normalizeIndianMobile, PHONE_ERROR, sanitizePhoneInput } from '../utils/validate.js';
import { hashPin } from '../utils/security.js';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { showToast } from '../components/Toast.jsx';

const emptyForm = {
  name: '', location: '', phone: '', pin: '',
  bw: 2, colour: 10, binding: 40, lamination: 30, staple: 0,
  opensAt: 8, closesAt: 20,
};

export default function Shops({ setView }) {
  const [shops, setShops] = useState([]);
  const [loadState, setLoadState] = useState('loading');
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const busyRef = useRef(false);

  const load = useCallback(async () => {
    try {
      setShops(await listItems('shops'));
      setLoadState('ready');
    } catch {
      setLoadState('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Re-check open/closed every minute so the label flips at opening time
  // without a manual refresh.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const pinError = form.pin !== '' && !/^\d{4}$/.test(form.pin)
    ? 'PIN must be exactly 4 digits.'
    : '';
  const phoneError = form.phone !== '' && !normalizeIndianMobile(form.phone) ? PHONE_ERROR : '';

  async function addShop(event) {
    event.preventDefault();
    if (busyRef.current) return;
    if (!form.name.trim() || !form.location.trim()) {
      setError('Enter the shop name and location.');
      return;
    }
    if (!/^\d{4}$/.test(form.pin)) {
      setError('Shop Desk PIN must be exactly 4 digits.');
      return;
    }
    if (form.phone && !normalizeIndianMobile(form.phone)) {
      setError(PHONE_ERROR);
      return;
    }
    const rates = {
      bw: Number(form.bw), colour: Number(form.colour),
      binding: Number(form.binding), lamination: Number(form.lamination),
      staple: Number(form.staple),
    };
    if (Object.values(rates).some((r) => !Number.isFinite(r) || r < 0 || r > 10000)) {
      setError('Rates must be between ₹0 and ₹10,000. Please check the rate fields.');
      return;
    }
    const opensAt = Number(form.opensAt);
    const closesAt = Number(form.closesAt);
    if (!(opensAt >= 0 && closesAt <= 24 && closesAt > opensAt)) {
      setError('Closing time must be after opening time.');
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const { pinHash, pinSalt } = await hashPin(form.pin);
      await addItem('shops', {
        name: form.name.trim().slice(0, 80), location: form.location.trim().slice(0, 120),
        phone: form.phone ? normalizeIndianMobile(form.phone) : '',
        pinHash, pinSalt, open: true, opensAt, closesAt, rates,
      });
      setForm(emptyForm);
      setMessage('Shop added. Use your PIN on the Shop Desk page to see incoming orders.');
      showToast('Shop added — open Shop Desk with your PIN');
      load();
    } catch {
      setError('Could not add the shop. Please try again.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <main className="section shops-page">
      <h1>Campus print shops</h1>
      {loadState === 'loading' && (
        <>
          <Loading label="Loading shops…" />
          <div className="grid three" aria-hidden="true">
            <div className="card shop-skeleton"><i /><i /><i /><i /></div>
            <div className="card shop-skeleton"><i /><i /><i /><i /></div>
            <div className="card shop-skeleton"><i /><i /><i /><i /></div>
          </div>
        </>
      )}
      {loadState === 'error' && (
        <p className="error" role="alert">Could not load shops. Please reload the page.</p>
      )}
      {loadState === 'ready' && shops.length === 0 && (
        <EmptyState variant="shop">No shops have joined yet. Add the first one below.</EmptyState>
      )}
      <div className="grid three">
        {shops.map((shop) => {
          const openNow = isShopOpenNow(shop, now);
          const hours = shopHours(shop);
          return (
            <article className="card" key={shop.id}>
              <h3>{shop.name}</h3>
              <p className="muted">{shop.location}</p>
              <p className={openNow ? 'open-now' : 'closed-now'}>
                {openNow ? 'Open now' : 'Closed'}
                {hours && (
                  <span className="muted">
                    {' '}· {formatHour(hours.opensAt)} – {formatHour(hours.closesAt)}
                    {openNow
                      ? ` · closes ${formatHour(hours.closesAt)}`
                      : ` · opens ${formatHour(hours.opensAt)}`}
                  </span>
                )}
              </p>
              <ul className="rate-list compact">
                <li><span>B/W page</span><span>{formatRupees(shop.rates.bw)}</span></li>
                <li><span>Colour page</span><span>{formatRupees(shop.rates.colour)}</span></li>
                <li><span>Binding</span><span>{formatRupees(shop.rates.binding)}</span></li>
                <li><span>Lamination</span><span>{formatRupees(shop.rates.lamination)}</span></li>
                <li><span>Stapling</span><span>{formatRupees(shop.rates.staple)}</span></li>
              </ul>
              <button
                className="btn primary block"
                onClick={() => setView('order', { shop: shop.id })}
              >
                Order here
              </button>
            </article>
          );
        })}
      </div>

      <section className="shops-add">
        <h2>Add your print shop</h2>
        <form onSubmit={addShop} className="form" noValidate>
          <label>Shop name<input value={form.name} onChange={set('name')} maxLength="80" autoComplete="organization" required /></label>
          <label>Location<input value={form.location} onChange={set('location')} placeholder="Near main gate" maxLength="120" autoComplete="street-address" required /></label>
          <label>Phone
            <input
              type="tel"
              value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: sanitizePhoneInput(e.target.value) }))}
              onPaste={(e) => handlePhonePaste(e, (v) => setForm((f) => ({ ...f, phone: v })))}
              inputMode="numeric" autoComplete="tel-national" maxLength={10}
              placeholder="9876543210" aria-invalid={Boolean(phoneError)}
            />
            {phoneError && <span className="field-error" role="alert">{phoneError}</span>}
          </label>
          <div className="form-row cols-2">
            <label>Opens at (24h)<input type="number" min="0" max="23" step="1" value={form.opensAt} onChange={set('opensAt')} /></label>
            <label>Closes at (24h)<input type="number" min="1" max="24" step="1" value={form.closesAt} onChange={set('closesAt')} /></label>
          </div>
          <div className="form-row cols-3">
            <label>B/W rate (₹)<input type="number" min="0" value={form.bw} onChange={set('bw')} /></label>
            <label>Colour rate (₹)<input type="number" min="0" value={form.colour} onChange={set('colour')} /></label>
            <label>Binding (₹)<input type="number" min="0" value={form.binding} onChange={set('binding')} /></label>
          </div>
          <div className="form-row cols-3">
            <label>Lamination (₹)<input type="number" min="0" value={form.lamination} onChange={set('lamination')} /></label>
            <label>Staple (₹)<input type="number" min="0" value={form.staple} onChange={set('staple')} /></label>
            <label>Shop Desk PIN (4 digits)
              <input
                type="password"
                value={form.pin}
                onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                inputMode="numeric"
                autoComplete="new-password"
                pattern="[0-9]{4}"
                maxLength="4"
                placeholder="••••"
                aria-invalid={Boolean(pinError)}
                required
              />
              {pinError && <span className="field-error" role="alert">{pinError}</span>}
            </label>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>{busy ? 'Adding…' : 'Add shop'}</button>
          {message && <p className="muted">{message}</p>}
        </form>
      </section>
    </main>
  );
}
