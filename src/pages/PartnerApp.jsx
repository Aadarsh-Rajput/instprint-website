// Vendor surface: Queue · Items · Money · Shop.
// Same orders as the student app; status moves one step at a time and the
// pickup OTP is verified here with the existing lockout protection.
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AppBar, BottomNav, DesktopNav, LoginScreen, EmptyNote, Icon, StatusPill, Switch } from '../components/app-ui.jsx';
import { showToast } from '../components/Toast.jsx';
import { ExamplePanel, FaqList, FeaturesGrid, HowSteps, RatesList, SummaryRows } from '../components/app-content.jsx';
import { mergeCatalogue } from '../data/catalogue.js';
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
    // Shop price/stock saves fire the same session event; reloading the
    // whole queue from Firestore on every edit made Items feel laggy.
    // Only reload when the signed-in identity actually changes.
    const off = onSessionChange(() => {
      const sess = getSession();
      const identity = sess ? `${sess.role}:${sess.email}:${sess.guestId || ''}` : 'none';
      if (identity !== identityRef.current) load();
    });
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

// One price field: local text state, commits on blur/Enter only.
// Typing must stay instant — no catalogue re-render per keystroke.
const PriceInput = memo(function PriceInput({ value, label, onCommit }) {
  const [text, setText] = useState(String(value));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setText(String(value)); }, [value]);
  const commit = () => {
    const clean = Math.max(0, Math.min(100000, Number(text.replace(/\D/g, '')) || 0));
    setText(String(clean));
    if (clean !== value) onCommit(clean);
  };
  return (
    <span className="rate-input small"><span aria-hidden="true">₹</span>
      <input type="text" inputMode="numeric" pattern="[0-9]*" enterKeyHint="done"
        aria-label={label} value={text}
        onFocus={(e) => { focused.current = true; e.target.select(); }}
        onChange={(e) => setText(e.target.value.replace(/\D/g, '').slice(0, 6))}
        onBlur={() => { focused.current = false; commit(); }}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    </span>
  );
});

const VariantRow = memo(function VariantRow({ variant, override, onPatch, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const price = override.price ?? variant.price;
  const inStock = (override.inStock ?? variant.inStock) !== false;
  return (
    <li className={inStock ? 'variant-row' : 'variant-row out'}>
      <span className="variant-name">
        <strong>{variant.label}</strong>
        {variant.sub && <small>{variant.sub}</small>}
        {variant.customEntryId && <small className="variant-added">Added by you</small>}
      </span>
      <span className="variant-controls">
        <PriceInput value={price} label={`Price for ${variant.label}`}
          onCommit={(next) => onPatch({ price: next })} />
        <Switch checked={inStock} label={inStock ? 'In stock' : 'Out of stock'}
          ariaLabel={`${variant.label} in stock`}
          onChange={(next) => onPatch({ inStock: next })} />
      </span>
      {variant.customEntryId && !confirming && (
        <span className="variant-actions">
          <button type="button" className="text-action" onClick={onEdit}>
            <Icon name="edit" size={16} /> Edit
          </button>
          <button type="button" className="text-action danger" onClick={() => setConfirming(true)}>
            <Icon name="trash" size={16} /> Delete
          </button>
        </span>
      )}
      {variant.customEntryId && confirming && (
        <span className="variant-actions" role="group" aria-label={`Delete ${variant.label}?`}>
          <span className="variant-confirm-text">Delete this item?</span>
          <button type="button" className="text-action danger" onClick={onDelete}>Yes, delete</button>
          <button type="button" className="text-action" onClick={() => setConfirming(false)}>Keep</button>
        </span>
      )}
    </li>
  );
});

function Items({ shopState, onUpdate }) {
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
        <input type="text" inputMode="decimal" enterKeyHint="done" value={rates[key] ?? ''}
          aria-label={label}
          onChange={(e) => {
            const v = e.target.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 8);
            dirty.current = true; setRates((prev) => ({ ...prev, [key]: v }));
          }} />
      </span>
    </label>
  );
  const saveRates = () => {
    const clean = Object.fromEntries(Object.entries(rates).map(([k, v]) =>
      [k, Math.max(0, Math.min(10000, Number(v) || 0))]));
    dirty.current = false;
    onUpdate({ rates: clean });
    setRates(Object.fromEntries(Object.entries(clean).map(([k, v]) => [k, String(v)])));
    showToast('Rates saved');
  };
  const setOverride = useCallback((key, patch) => {
    const overrides = { ...shopState.overrides, [key]: { ...(shopState.overrides[key] || {}), ...patch } };
    onUpdate({ overrides });
  }, [shopState.overrides, onUpdate]);

  const catalogue = mergeCatalogue(shopState.customItems);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState({ name: '', label: '', price: '', inStock: true });
  const [formError, setFormError] = useState('');
  const formRef = useRef(null);
  const openAddForm = () => {
    setEditingId(''); setForm({ name: '', label: '', price: '', inStock: true });
    setFormError(''); setFormOpen(true);
  };
  const openEditForm = (entry) => {
    setEditingId(entry.id);
    setForm({ name: entry.name, label: entry.label, price: String(entry.price), inStock: entry.inStock !== false });
    setFormError(''); setFormOpen(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const saveItem = () => {
    const name = form.name.trim().slice(0, 40);
    const label = form.label.trim().slice(0, 60);
    if (!name) { setFormError('Write the item name.'); return; }
    if (!label) { setFormError('Write the brand or option.'); return; }
    if (form.price === '' || Number.isNaN(Number(form.price))) { setFormError('Write the price.'); return; }
    const price = Math.max(0, Math.min(100000, Math.round(Number(form.price) || 0)));
    if (editingId) {
      onUpdate({ customItems: shopState.customItems.map((e) =>
        (e.id === editingId ? { ...e, name, label, price, inStock: form.inStock } : e)) });
      showToast('Item updated');
    } else {
      const bytes = new Uint8Array(6); crypto.getRandomValues(bytes);
      const id = `v-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
      onUpdate({ customItems: [...shopState.customItems, { id, name, label, price, inStock: form.inStock }] });
      showToast('Item added — students see it in Print');
    }
    setFormOpen(false); setEditingId('');
  };
  const patchCustom = (entryId, patch) => {
    onUpdate({ customItems: shopState.customItems.map((e) => (e.id === entryId ? { ...e, ...patch } : e)) });
  };
  const deleteCustom = (entry) => {
    onUpdate({ customItems: shopState.customItems.filter((e) => e.id !== entry.id) });
    showToast('Item deleted');
  };

  const totalVariants = catalogue.reduce((n, i) => n + i.variants.length, 0);
  const outCount = catalogue.reduce((n, i) => n + i.variants.filter((v) =>
    (shopState.overrides[`${i.id}:${v.id}`]?.inStock ?? v.inStock) === false).length, 0);
  return (
    <>
      <h1 className="page-title">Items</h1>
      {!formOpen && (
        <button type="button" className="btn btn-gold btn-block add-item-btn" onClick={openAddForm}>
          <Icon name="plus" size={19} /> Add item
        </button>
      )}
      {formOpen && (
        <section className="card add-item-card" ref={formRef}>
          <h2>{editingId ? 'Edit item' : 'Add item'}</h2>
          <div className="add-item-grid">
            <label className="rate-field"><span>Item name</span>
              <input type="text" maxLength={40} placeholder="Glue stick" autoComplete="off"
                value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </label>
            <label className="rate-field"><span>Brand / option</span>
              <input type="text" maxLength={60} placeholder="Fevicol · 15 g" autoComplete="off"
                value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} />
            </label>
            <label className="rate-field"><span>Price</span>
              <span className="rate-input">₹
                <input type="text" inputMode="numeric" pattern="[0-9]*" enterKeyHint="done" placeholder="25"
                  aria-label="Price in rupees" value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value.replace(/\D/g, '').slice(0, 6) }))} />
              </span>
            </label>
            <div className="add-item-stock">
              <span>Stock</span>
              <Switch checked={form.inStock} label={form.inStock ? 'In stock' : 'Out of stock'}
                ariaLabel="Item in stock"
                onChange={(next) => setForm((f) => ({ ...f, inStock: next }))} />
            </div>
          </div>
          {formError && <p className="error" role="alert">{formError}</p>}
          <div className="add-item-actions">
            <button type="button" className="btn btn-gold" onClick={saveItem}>
              {editingId ? 'Save changes' : 'Add item'}
            </button>
            <button type="button" className="btn btn-ghost"
              onClick={() => { setFormOpen(false); setEditingId(''); }}>Cancel</button>
          </div>
          <p className="note">Students see it in Print stationery. Same name as an existing item adds a brand option under it.</p>
        </section>
      )}
      <SummaryRows title="Catalogue"
        rows={[['Stationery items', String(catalogue.length)], ['Brand options', String(totalVariants)], ['Out of stock', String(outCount)], ['Added by you', String(shopState.customItems.length)]]} />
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
          {catalogue.map((item) => (
            <details key={item.id} className="stationery-item">
              <summary>
                <span className="stationery-summary-text"><strong>{item.name}</strong><small>{item.variants.length} options</small></span>
                <Icon name="chevron" size={20} />
              </summary>
              <ul>
                {item.variants.map((v) => {
                  const key = `${item.id}:${v.id}`;
                  const entry = v.customEntryId
                    ? shopState.customItems.find((e) => e.id === v.customEntryId) : null;
                  return (
                    <VariantRow key={v.id} variant={v}
                      override={entry ? {} : (shopState.overrides[key] || {})}
                      onPatch={(patch) => (entry ? patchCustom(entry.id, patch) : setOverride(key, patch))}
                      onEdit={entry ? () => openEditForm(entry) : undefined}
                      onDelete={entry ? () => deleteCustom(entry) : undefined} />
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
  // Refresh local state immediately after save (the session event also
  // fires, but the direct update keeps the switch/price instant).
  const updateShop = useCallback((patch) => {
    saveShopState(patch);
    setShopState(getShopState());
  }, []);
  const toggleOpen = () => {
    updateShop({ open: !shopState.open });
    showToast(shopState.open ? 'Shop closed' : 'Shop open');
  };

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
              <Switch checked={shopState.open} label={shopState.open ? 'Open' : 'Closed'}
                ariaLabel="Shop open for orders" onChange={toggleOpen} />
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
            <div className="home-more">
              <FeaturesGrid />
              <ExamplePanel />
              <HowSteps vendor />
              <FaqList vendor />
            </div>
          </>
        )}

        {tab === 'items' && <Items shopState={shopState} onUpdate={updateShop} />}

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
            <section className="card shop-status-card">
              <div className="shop-card-head">
                <span className="shop-avatar"><Icon name="shop" size={24} /></span>
                <div>
                  <strong>{CAMPUS_SHOP.name}</strong>
                  <small><Icon name="pin" size={14} /> {CAMPUS_SHOP.location}</small>
                </div>
              </div>
              <div className="shop-open-row">
                <span>
                  <strong>{shopState.open ? 'Open for orders' : 'Closed'}</strong>
                  <small>{shopState.open ? 'Students can order now' : 'New orders are paused'}</small>
                </span>
                <Switch checked={shopState.open} label={shopState.open ? 'Open' : 'Closed'}
                  ariaLabel="Shop open for orders" onChange={toggleOpen} />
              </div>
            </section>
            <nav className="shop-quick" aria-label="Vendor shortcuts">
              <button type="button" onClick={() => select('queue')}>
                <Icon name="queue" size={22} />
                <span><strong>Queue</strong><small>{newCount} new · {active.length} active</small></span>
                <Icon name="chevron" size={18} />
              </button>
              <button type="button" onClick={() => select('items')}>
                <Icon name="items" size={22} />
                <span><strong>Items</strong><small>Rates, stock, add item</small></span>
                <Icon name="chevron" size={18} />
              </button>
              <button type="button" onClick={() => select('money')}>
                <Icon name="money" size={22} />
                <span><strong>Money</strong><small>{formatRupees(earnedToday)} collected today</small></span>
                <Icon name="chevron" size={18} />
              </button>
            </nav>
            <SummaryRows title="Shop details"
              rows={[['Signed in as', session.email || 'Not signed in (showing only)'], ['Hours', '8:00 AM – 8:00 PM'], ['Payment', 'Pay at pickup']]} />
            <RatesList rates={shopState.rates} title="Your rates" />
            <section className="card menu-list">
              <button type="button" onClick={() => { setSession('student', session.email || '', session.name || '', session.uid || ''); go('#/app'); }}><Icon name="printer" size={20} /> Switch to student</button>
              <button type="button" onClick={() => { signOutAuth(); clearSession(); go('#/'); }}><Icon name="logout" size={20} /> Log out</button>
            </section>
          </>
        )}
      </main>
      <BottomNav tabs={TABS} active={tab} onSelect={select} badges={{ queue: newCount }} />
    </div>
  );
}
