// Vendor surface: Queue · Items · Money · Shop.
// Same orders as the student app; status moves one step at a time and the
// pickup OTP is verified here with the existing lockout protection.
import { useCallback, useEffect, useState } from 'react';
import { AppBar, BottomNav, EmptyNote, Icon, StatusPill } from '../components/app-ui.jsx';
import { showToast } from '../components/Toast.jsx';
import { STATIONERY } from '../data/catalogue.js';
import { updateItem } from '../services/store.js';
import {
  DEMO_SHOP, STATUS_FLOW, clearSession, getOrderExtras, getSession, getShopState,
  listDemoOrders, onDemoChange, saveShopState, setSession,
} from '../services/demo.js';
import { formatRupees } from '../utils/pricing.js';
import {
  attemptLock, clearAttempts, isSafeDownloadUrl, lockoutMessage, maskPhone, recordFailedAttempt,
} from '../utils/security.js';

const TABS = [['queue', 'Queue', 'queue'], ['items', 'Items', 'items'], ['money', 'Money', 'money'], ['shop', 'Shop', 'shop']];
const NEXT = { Placed: ['Accepted', 'Accept order'], Accepted: ['Printing', 'Start printing'], Printing: ['Ready', 'Mark ready'] };

function useOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setOrders(await listDemoOrders()); setError(''); }
    catch { setError('Could not load queue. Check connection.'); }
  }, []);
  useEffect(() => {
    load();
    const id = setInterval(load, 4000);
    const off = onDemoChange(load);
    return () => { clearInterval(id); off(); };
  }, [load]);
  return { orders, error, reload: load };
}

function QueueCard({ order, extras, onChanged }) {
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const next = NEXT[order.status];
  const lines = extras?.stationery || [];
  const fileHref = isSafeDownloadUrl(order.fileDataUrl) ? order.fileDataUrl
    : isSafeDownloadUrl(order.fileUrl) ? order.fileUrl : null;

  async function advance() {
    if (!next || busy) return;
    setBusy(true);
    try {
      await updateItem('orders', order.id, { status: next[0] });
      showToast(`${order.code} · ${next[0]}`);
      onChanged();
    } catch { setMsg('Could not update. Try again.'); }
    finally { setBusy(false); }
  }

  async function verifyOtp() {
    if (busy) return;
    const lockKey = `instprint-otp-${order.id}`;
    const lock = attemptLock(lockKey);
    if (lock.locked) { setMsg(lockoutMessage(lock.retryAfterMs)); return; }
    if (otp.trim() !== String(order.otp || '')) {
      const after = recordFailedAttempt(lockKey);
      setMsg(after.locked ? lockoutMessage(after.retryAfterMs) : 'Wrong OTP. Ask the student to check.');
      return;
    }
    setBusy(true);
    try {
      await updateItem('orders', order.id, { status: 'Collected' });
      clearAttempts(lockKey);
      showToast(`${order.code} collected`);
      onChanged();
    } catch { setMsg('Could not complete. Try again.'); }
    finally { setBusy(false); }
  }

  return (
    <article className="order-card">
      <div className="order-card-head">
        <strong>{order.fileName || 'Print order'}</strong>
        <StatusPill status={order.status} />
      </div>
      <p className="order-meta">
        {order.customerName} · {maskPhone(order.phone)} · {order.code}
      </p>
      <p className="order-meta">
        {order.pages} pages · {order.colourPages} colour · {order.copies} {order.copies === 1 ? 'copy' : 'copies'} · {order.paper}
        {order.duplex ? ' · Back-to-back' : ' · Single side'}
        {order.options?.binding ? ' · Spiral' : order.options?.lamination ? ' · Lamination' : order.options?.staple ? ' · Staple' : ''}
      </p>
      {lines.length > 0 && <p className="order-meta">Stationery: {lines.map((l) => `${l.qty} × ${l.label}`).join(', ')}</p>}
      <div className="order-card-foot">
        {fileHref ? (
          <a className="download-link" href={fileHref} download={order.fileName || 'print-file'}
            target="_blank" rel="noopener noreferrer">
            <Icon name="download" size={17} /> File
          </a>
        ) : <span className="order-meta">{order.fileStored ? 'File attached' : 'Student brings file'}</span>}
        <strong>{formatRupees(order.total)}</strong>
      </div>
      {next && (
        <button type="button" className="btn btn-gold btn-block" disabled={busy} onClick={advance}>
          {busy ? 'Updating…' : next[1]}
        </button>
      )}
      {order.status === 'Ready' && (
        <div className="otp-verify">
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="Student OTP"
            aria-label={`Pickup OTP for ${order.code}`} value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} />
          <button type="button" className="btn btn-dark" disabled={busy || otp.length !== 6} onClick={verifyOtp}>
            Verify &amp; complete
          </button>
        </div>
      )}
      {msg && <p className="error" role="alert">{msg}</p>}
    </article>
  );
}

function Items({ shopState }) {
  const [rates, setRates] = useState(shopState.rates);
  useEffect(() => setRates(shopState.rates), [shopState.rates]);
  const rateField = (key, label) => (
    <label className="rate-field">
      <span>{label}</span>
      <span className="rate-input">₹
        <input type="number" min="0" max="10000" inputMode="decimal" value={rates[key]}
          onChange={(e) => setRates({ ...rates, [key]: Math.max(0, Math.min(10000, Number(e.target.value) || 0)) })} />
      </span>
    </label>
  );
  const setOverride = (key, patch) => {
    const overrides = { ...shopState.overrides, [key]: { ...(shopState.overrides[key] || {}), ...patch } };
    saveShopState({ overrides });
  };

  return (
    <>
      <h1 className="page-title">Items</h1>
      <section className="card">
        <h2>Print rates</h2>
        <div className="rate-grid">
          {rateField('bw', 'B/W / page')}
          {rateField('colour', 'Colour / page')}
          {rateField('binding', 'Spiral binding')}
          {rateField('lamination', 'Lamination')}
        </div>
        <button type="button" className="btn btn-gold btn-block"
          onClick={() => { saveShopState({ rates }); showToast('Rates saved'); }}>
          Save rates
        </button>
        <p className="note">Staple &amp; punching stay free.</p>
      </section>

      <section className="card">
        <h2>Stationery</h2>
        <div className="stationery-list">
          {STATIONERY.map((item) => (
            <details key={item.id} className="stationery-item">
              <summary><span><strong>{item.name}</strong><small>{item.variants.length} options</small></span></summary>
              <ul>
                {item.variants.map((v) => {
                  const key = `${item.id}:${v.id}`;
                  const o = shopState.overrides[key] || {};
                  const price = o.price ?? v.price;
                  const inStock = o.inStock !== false;
                  return (
                    <li key={v.id} className={inStock ? '' : 'out'}>
                      <span className="variant-name"><span><strong>{v.label}</strong>{v.sub && <small>{v.sub}</small>}</span></span>
                      <span className="rate-input small">₹
                        <input type="number" min="0" max="100000" inputMode="numeric" value={price}
                          aria-label={`Price for ${v.label}`}
                          onChange={(e) => setOverride(key, { price: Math.max(0, Math.min(100000, Number(e.target.value) || 0)) })} />
                      </span>
                      <button type="button" className={inStock ? 'stock-toggle on' : 'stock-toggle'}
                        aria-pressed={inStock} onClick={() => setOverride(key, { inStock: !inStock })}>
                        {inStock ? 'In stock' : 'Out'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

export default function PartnerApp({ tab, go }) {
  const [session, setLocalSession] = useState(getSession);
  const { orders, error, reload } = useOrders();
  const [shopState, setShopState] = useState(getShopState);
  useEffect(() => onDemoChange(() => { setShopState(getShopState()); setLocalSession(getSession()); }), []);

  const extras = getOrderExtras();
  const active = orders.filter((o) => o.status !== 'Collected');
  const done = orders.filter((o) => o.status === 'Collected');
  const earned = done.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const pending = active.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const newCount = orders.filter((o) => o.status === 'Placed').length;

  if (!session || session.role !== 'vendor') {
    return (
      <main className="login-screen">
        <div className="login-card">
          <span className="login-icon"><Icon name="shop" size={28} /></span>
          <h1>Vendor login</h1>
          <p>Orders, items and earnings in one queue.</p>
          <button type="button" className="btn btn-gold btn-block"
            onClick={() => { setSession('vendor'); setLocalSession(getSession()); }}>
            Enter as vendor · Demo
          </button>
          <small>Demo login for presentation. Real shops are verified before going live.</small>
          <button type="button" className="text-btn" onClick={() => go('#/')}>Back to home</button>
        </div>
      </main>
    );
  }

  const select = (id) => go(id === 'queue' ? '#/partner' : `#/partner/${id}`);

  return (
    <div className="app-shell">
      <AppBar title="Vendor" sub={DEMO_SHOP.name} />
      <main className="app-main">
        {error && <p className="error" role="alert">{error}</p>}

        {tab === 'queue' && (
          <>
            <section className="queue-head">
              <div>
                <h1 className="page-title">Queue</h1>
                <p className="order-meta">{active.length} active · {newCount} new</p>
              </div>
              <button type="button" className={shopState.open ? 'open-toggle on' : 'open-toggle'}
                aria-pressed={shopState.open}
                onClick={() => { saveShopState({ open: !shopState.open }); showToast(shopState.open ? 'Shop closed' : 'Shop open'); }}>
                <span />{shopState.open ? 'Open' : 'Closed'}
              </button>
            </section>
            <div className="stat-row">
              {STATUS_FLOW.slice(0, 4).map((s) => (
                <div key={s}><strong>{orders.filter((o) => o.status === s).length}</strong><small>{s === 'Placed' ? 'New' : s}</small></div>
              ))}
            </div>
            {active.length === 0
              ? <EmptyNote title="Queue is clear" text="New student orders appear here live." />
              : active.map((o) => <QueueCard key={o.id} order={o} extras={extras[o.code]} onChanged={reload} />)}
            {done.length > 0 && (
              <>
                <h2 className="section-title">Completed</h2>
                {done.slice(0, 5).map((o) => <QueueCard key={o.id} order={o} extras={extras[o.code]} onChanged={reload} />)}
              </>
            )}
          </>
        )}

        {tab === 'items' && <Items shopState={shopState} />}

        {tab === 'money' && (
          <>
            <h1 className="page-title">Money</h1>
            <section className="money-hero">
              <small>Collected</small>
              <strong>{formatRupees(earned)}</strong>
              <span>{done.length} completed · {formatRupees(pending)} in queue</span>
            </section>
            <section className="card">
              <h2>Recent</h2>
              {orders.length === 0
                ? <EmptyNote title="No orders yet" />
                : orders.slice(0, 10).map((o) => (
                  <div key={o.id} className="money-row">
                    <span><strong>{o.code}</strong><small>{o.status}</small></span>
                    <strong>{formatRupees(o.total)}</strong>
                  </div>
                ))}
              <p className="note">Demo: pay-at-pickup, no commission deducted.</p>
            </section>
          </>
        )}

        {tab === 'shop' && (
          <>
            <h1 className="page-title">Shop</h1>
            <section className="card shop-card">
              <div className="shop-card-head">
                <span className="shop-avatar"><Icon name="shop" /></span>
                <div><strong>{DEMO_SHOP.name}</strong><small>{DEMO_SHOP.location}</small></div>
                <span className={shopState.open ? 'open-pill' : 'open-pill closed'}>{shopState.open ? 'Open' : 'Closed'}</span>
              </div>
              <p className="order-meta">8:00 AM – 8:00 PM · Demo shop</p>
              <button type="button" className="btn btn-dark btn-block"
                onClick={() => saveShopState({ open: !shopState.open })}>
                {shopState.open ? 'Close shop' : 'Open shop'}
              </button>
            </section>
            <section className="card menu-list">
              <button type="button" onClick={() => select('items')}><Icon name="items" size={20} /> Rates &amp; stationery</button>
              <button type="button" onClick={() => { setSession('student'); go('#/app'); }}><Icon name="printer" size={20} /> Switch to student demo</button>
              <button type="button" onClick={() => { clearSession(); go('#/'); }}><Icon name="logout" size={20} /> Log out</button>
            </section>
            <p className="note center">Real launch: verified shop, secure login, private files.</p>
          </>
        )}
      </main>
      <BottomNav tabs={TABS} active={tab} onSelect={select} badges={{ queue: newCount }} />
    </div>
  );
}
