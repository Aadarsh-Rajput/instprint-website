// Vendor surface: Queue · Items · Money · Shop.
// Same orders as the student app; status moves one step at a time and the
// pickup OTP is verified here with the existing lockout protection.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppBar, BottomNav, DesktopNav, LoginScreen, EmptyNote, Icon, StatusPill } from '../components/app-ui.jsx';
import { showToast } from '../components/Toast.jsx';
import { ExamplePanel, FaqList, FeaturesGrid, HowSteps, RatesList, SummaryRows } from '../components/app-content.jsx';
import { STATIONERY } from '../data/catalogue.js';
import {
  CAMPUS_SHOP, clearSession, getOrderExtras, getSession, getShopState,
  listShopOrders, onSessionChange, saveShopState, setSession, updateShopOrder,
} from '../services/session.js';
import { signOutAuth } from '../services/auth.js';
import { ordersSignature } from '../utils/orders.js';
import { formatRupees } from '../utils/pricing.js';
import {
  attemptLock, clearAttempts, isSafeDownloadUrl, lockoutMessage, maskPhone, recordFailedAttempt,
} from '../utils/security.js';

const TABS = [['queue', 'Queue', 'queue'], ['items', 'Items', 'items'], ['money', 'Money', 'money'], ['shop', 'Shop', 'shop']];
const NEXT = { Placed: ['Accepted', 'Accept order'], Accepted: ['Printing', 'Start printing'], Printing: ['Ready', 'Mark ready'] };

function useOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const identityRef = useRef('');
  const load = useCallback(async () => {
    const sess = getSession();
    const identity = sess ? `${sess.role}:${sess.email}:${sess.guestId || ''}` : 'none';
    if (identity !== identityRef.current) { identityRef.current = identity; setOrders([]); setLoading(true); }
    try { const next = await listShopOrders(); setOrders((prev) => (ordersSignature(prev) === ordersSignature(next) ? prev : next)); setError(''); }
    catch { setError('Could not load queue. Check connection.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, 8000); // status sync, paused when tab hidden
    const off = onSessionChange(load);
    return () => { clearInterval(id); off(); };
  }, [load]);
  return { orders, loading, error, reload: load };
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
      await updateShopOrder(order.id, { status: next[0] });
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
      await updateShopOrder(order.id, { status: 'Collected' });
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
        {order.options?.binding ? ' · Spiral' : order.options?.lamination ? ' · Lamination' : order.options?.staple ? ' · Staple' : ''}{order.options?.punch ? ' · Punching' : ''}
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
  // Rates kept as text so the field can be cleared / decimals typed;
  // unsaved edits are never reset by stationery saves re-rendering.
  const [rates, setRates] = useState(() => Object.fromEntries(
    Object.entries(shopState.rates).map(([k, v]) => [k, String(v)])));
  const dirty = useRef(false);
  useEffect(() => {
    if (!dirty.current) setRates(Object.fromEntries(
      Object.entries(shopState.rates).map(([k, v]) => [k, String(v)])));
  }, [shopState.rates]);
  const rateField = (key, label) => (
    <label className="rate-field">
      <span>{label}</span>
      <span className="rate-input">₹
        <input type="text" inputMode="decimal" value={rates[key] ?? ''}
          aria-label={label}
          onChange={(e) => {
            const v = e.target.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 8);
            dirty.current = true; setRates({ ...rates, [key]: v });
          }} />
      </span>
    </label>
  );
  const saveRates = () => {
    const clean = Object.fromEntries(Object.entries(rates).map(([k, v]) =>
      [k, Math.max(0, Math.min(10000, Number(v) || 0))]));
    dirty.current = false;
    saveShopState({ rates: clean });
    setRates(Object.fromEntries(Object.entries(clean).map(([k, v]) => [k, String(v)])));
    showToast('Rates saved');
  };
  const setOverride = (key, patch) => {
    const overrides = { ...shopState.overrides, [key]: { ...(shopState.overrides[key] || {}), ...patch } };
    saveShopState({ overrides });
  };

  const totalVariants = STATIONERY.reduce((n, i) => n + i.variants.length, 0);
  const outCount = STATIONERY.reduce((n, i) => n + i.variants.filter((v) => shopState.overrides[`${i.id}:${v.id}`]?.inStock === false).length, 0);
  return (
    <>
      <h1 className="page-title">Items</h1>
      <SummaryRows title="Catalogue" note="Price and stock changes show in student Print immediately."
        rows={[['Stationery items', String(STATIONERY.length)], ['Brand options', String(totalVariants)], ['Out of stock', String(outCount)], ['Staple & punching', 'Free']]} />
      <section className="card">
        <h2>Print rates</h2>
        <div className="rate-grid">
          {rateField('bw', 'B/W / page')}
          {rateField('colour', 'Colour / page')}
          {rateField('binding', 'Spiral binding')}
          {rateField('lamination', 'Lamination')}
        </div>
        <button type="button" className="btn btn-gold btn-block"
          onClick={saveRates}>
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
                        <input type="text" inputMode="numeric" defaultValue={price} key={`${key}-${price}`}
                          aria-label={`Price for ${v.label}`}
                          onBlur={(e) => setOverride(key, { price: Math.max(0, Math.min(100000, Number(e.target.value.replace(/\D/g, '')) || 0)) })} />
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
  const { orders, loading, error, reload } = useOrders();
  const [shopState, setShopState] = useState(getShopState);
  useEffect(() => onSessionChange(() => { setShopState(getShopState()); setLocalSession(getSession()); }), []);

  const extras = getOrderExtras();
  const active = orders.filter((o) => o.status !== 'Collected' && o.status !== 'Cancelled')
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)); // oldest first: nobody buried
  const cancelled = orders.filter((o) => o.status === 'Cancelled');
  const done = orders.filter((o) => o.status === 'Collected');
  const earned = done.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const doneToday = done.filter((o) => (o.createdAt || 0) >= startOfDay.getTime());
  const earnedToday = doneToday.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const pending = active.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const newCount = orders.filter((o) => o.status === 'Placed').length;

  if (!session || session.role !== 'vendor') {
    return <LoginScreen role="vendor" title="Vendor login" text="6-digit OTP on email. No password." icon="shop" go={go}
      onLogin={() => setLocalSession(getSession())} />;
  }

  const select = (id) => go(id === 'queue' ? '#/partner' : `#/partner/${id}`);

  return (
    <div className="app-shell">
      <AppBar title="Vendor" sub={session.name || CAMPUS_SHOP.name} />
      <DesktopNav tabs={TABS} active={tab} onSelect={select} badges={{queue: newCount}} />
      <main className="app-main">
        {error && <p className="error" role="alert">{error}</p>}

        {tab === 'queue' && (
          <>
            <section className="queue-head">
              <div>
                <h1 className="page-title">Queue</h1>
                <p className="order-meta">{newCount} new · {orders.filter((o) => o.status === 'Printing').length} printing · {orders.filter((o) => o.status === 'Ready').length} ready</p>
              </div>
              <button type="button" className={shopState.open ? 'open-toggle on' : 'open-toggle'}
                aria-pressed={shopState.open}
                onClick={() => { saveShopState({ open: !shopState.open }); showToast(shopState.open ? 'Shop closed' : 'Shop open'); }}>
                <span />{shopState.open ? 'Open' : 'Closed'}
              </button>
            </section>
            {loading && orders.length === 0
              ? <EmptyNote title="Loading queue…" />
              : active.length === 0
              ? <EmptyNote title="Queue is clear" text="New student orders appear here live." />
              : active.map((o) => <QueueCard key={o.id} order={o} extras={extras[o.code]} onChanged={reload} />)}
            {cancelled.length > 0 && (
              <>
                <h2 className="section-title">Cancelled</h2>
                {cancelled.slice(0, 5).map((o) => <QueueCard key={o.id} order={o} extras={extras[o.code]} onChanged={reload} />)}
              </>
            )}
            {done.length > 0 ? (
              <>
                <h2 className="section-title">Recent completed</h2>
                {done.slice(0, 5).map((o) => <QueueCard key={o.id} order={o} extras={extras[o.code]} onChanged={reload} />)}
              </>
            ) : (
              <section className="card fill-card fill-half">
                <h2>Recent completed</h2>
                <p className="note">Completed orders will appear here after OTP pickup.</p>
              </section>
            )}
            <SummaryRows title="Today" note="Students pay at your counter. No commission deducted."
              rows={[['Collected today', formatRupees(earnedToday)], ['Completed today', String(doneToday.length)], ['In queue', `${active.length} · ${formatRupees(pending)}`], ['New orders', String(newCount)]]} />
            <section className="card shop-summary">
              <div className="shop-card-head">
                <span className="shop-avatar"><Icon name="shop" /></span>
                <div><strong>{CAMPUS_SHOP.name}</strong><small>{CAMPUS_SHOP.location}</small></div>
                <span className={shopState.open ? 'open-pill' : 'open-pill closed'}>{shopState.open ? 'Open' : 'Closed'}</span>
              </div>
              <p className="shop-hours">8:00 AM – 8:00 PM</p>
              <button type="button" className="btn btn-dark btn-block" onClick={() => select('items')}>Rates &amp; stationery</button>
            </section>
            <div className="home-more">
              <FeaturesGrid />
              <ExamplePanel />
              <HowSteps vendor />
              <FaqList vendor />
            </div>
          </>
        )}

        {tab === 'items' && <Items shopState={shopState} />}

        {tab === 'money' && (
          <>
            <h1 className="page-title">Money</h1>
            <section className="card money-summary">
              <small>Collected (all time)</small>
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
                    <strong>{o.status === 'Cancelled' ? '—' : formatRupees(o.total)}</strong>
                  </div>
                ))}
              <p className="note">Pay at pickup. No commission deducted.</p>
            </section>
            <SummaryRows title="Queue value" note="Amount to collect when these orders are picked up."
              rows={['Placed', 'Accepted', 'Printing', 'Ready'].map((status) => {
                const list = orders.filter((o) => o.status === status);
                return [status, `${list.length} · ${formatRupees(list.reduce((sum, o) => sum + (Number(o.total) || 0), 0))}`];
              })} />
            <RatesList rates={shopState.rates} title="Your rates" />
            <HowSteps vendor />
            <FaqList vendor />
          </>
        )}

        {tab === 'shop' && (
          <>
            <h1 className="page-title">Shop</h1>
            <section className="card shop-summary">
              <div className="shop-card-head">
                <span className="shop-avatar"><Icon name="shop" /></span>
                <div><strong>{CAMPUS_SHOP.name}</strong><small>{CAMPUS_SHOP.location}</small></div>
                <span className={shopState.open ? 'open-pill' : 'open-pill closed'}>{shopState.open ? 'Open' : 'Closed'}</span>
              </div>
              <p className="shop-hours">8:00 AM – 8:00 PM</p>
              <button type="button" className="btn btn-dark btn-block"
                onClick={() => saveShopState({ open: !shopState.open })}>
                {shopState.open ? 'Close shop' : 'Open shop'}
              </button>
            </section>
            <section className="card menu-list">
              <button type="button" onClick={() => select('items')}><Icon name="items" size={20} /> Rates &amp; stationery</button>
              <button type="button" onClick={() => { setSession('student', session.email || '', session.name || '', session.uid || ''); go('#/app'); }}><Icon name="printer" size={20} /> Switch to student</button>
              <button type="button" onClick={() => { signOutAuth(); clearSession(); go('#/'); }}><Icon name="logout" size={20} /> Log out</button>
            </section>
            <SummaryRows title="Shop details"
              rows={[['Signed in as', session.email || 'Not signed in (showing only)'], ['Location', CAMPUS_SHOP.location], ['Hours', '8:00 AM – 8:00 PM'], ['Status', shopState.open ? 'Open for orders' : 'Closed'], ['Payment', 'Pay at pickup']]} />
            <RatesList rates={shopState.rates} title="Your rates" />
            <HowSteps vendor />
            <FaqList vendor />
            
          </>
        )}
      </main>
      <BottomNav tabs={TABS} active={tab} onSelect={select} badges={{ queue: newCount }} />
    </div>
  );
}
