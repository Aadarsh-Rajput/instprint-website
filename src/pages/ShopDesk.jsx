import { useCallback, useEffect, useState } from 'react';
import { backendMode, listItems, updateItem } from '../services/store.js';
import { formatRupees } from '../utils/pricing.js';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { showToast } from '../components/Toast.jsx';

const flow = ['Placed', 'Accepted', 'Printing', 'Ready', 'Collected'];
// Only the unlocked shop id is remembered for this browser tab session —
// never the PIN itself. Refreshing the page keeps the desk unlocked;
// closing the tab locks it again.
const UNLOCK_KEY = 'instprint-desk-unlocked-shop';

export default function ShopDesk() {
  const [shops, setShops] = useState([]);
  const [loadState, setLoadState] = useState('loading');
  const [shopId, setShopId] = useState('');
  const [pin, setPin] = useState('');
  const [unlockedShopId, setUnlockedShopId] = useState('');
  const [orders, setOrders] = useState([]);
  const [ordersState, setOrdersState] = useState('idle');
  const [otpInputs, setOtpInputs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOrders = useCallback(async () => {
    setOrdersState('loading');
    try {
      setOrders(await listItems('orders'));
      setOrdersState('ready');
    } catch {
      setOrdersState('error');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    listItems('shops')
      .then((items) => {
        if (cancelled) return;
        setShops(items);
        setLoadState('ready');
        let remembered = '';
        try { remembered = sessionStorage.getItem(UNLOCK_KEY) || ''; } catch { /* ignore */ }
        const rememberedShop = items.find((s) => s.id === remembered);
        if (rememberedShop) {
          setShopId(rememberedShop.id);
          setUnlockedShopId(rememberedShop.id);
          loadOrders();
        } else {
          if (remembered) {
            try { sessionStorage.removeItem(UNLOCK_KEY); } catch { /* ignore */ }
          }
          setShopId(items[0]?.id || '');
        }
      })
      .catch(() => {
        if (!cancelled) setLoadState('error');
      });
    return () => { cancelled = true; };
  }, [loadOrders]);

  const shop = shops.find((s) => s.id === shopId);
  const unlockedShop = shops.find((s) => s.id === unlockedShopId);
  const shopOrders = orders
    .filter((o) => o.shopId === unlockedShopId)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const earnings = shopOrders
    .filter((o) => o.status === 'Collected')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  async function unlock(event) {
    event.preventDefault();
    if (loadState !== 'ready') return;
    if (!shop) {
      setError('No shop selected. Add a shop on the Shops page first.');
      return;
    }
    if (pin !== shop.pin) {
      setError('Wrong PIN for this shop.');
      return;
    }
    setError('');
    setPin('');
    setUnlockedShopId(shop.id);
    showToast('Shop Desk unlocked');
    try { sessionStorage.setItem(UNLOCK_KEY, shop.id); } catch { /* ignore */ }
    loadOrders();
  }

  function lock() {
    setUnlockedShopId('');
    setOrders([]);
    setError('');
    try { sessionStorage.removeItem(UNLOCK_KEY); } catch { /* ignore */ }
  }

  async function moveOrder(order, nextStatus) {
    if (busy) return;
    if (nextStatus === 'Collected' && otpInputs[order.id] !== order.otp) {
      setError(`Enter the correct pickup OTP for order ${order.code} before marking collected.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await updateItem('orders', order.id, { status: nextStatus });
      showToast(`Order ${order.code} marked ${nextStatus}`);
      await loadOrders();
    } catch {
      setError('Could not update that order. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  // Loading / error states first: the desk must never render blank while
  // shops are still loading (that used to crash on shop.name).
  if (loadState === 'loading') {
    return (
      <main className="section narrow">
        <h1>Shop Desk</h1>
        <Loading label="Loading shops…" />
      </main>
    );
  }
  if (loadState === 'error') {
    return (
      <main className="section narrow">
        <h1>Shop Desk</h1>
        <p className="error">Could not load shops. Please reload the page and try again.</p>
        <button className="btn primary" onClick={() => window.location.reload()}>Reload</button>
      </main>
    );
  }

  if (!unlockedShop) {
    return (
      <main className="section narrow">
        <h1>Shop Desk</h1>
        <p className="muted">For print shop owners: unlock with the PIN you set when adding your shop.</p>
        {shops.length === 0 ? (
          <EmptyState variant="shop">No shops have joined yet. Add your shop on the Shops page first.</EmptyState>
        ) : (
          <form onSubmit={unlock} className="form" noValidate>
            <label>Shop
              <select value={shopId} onChange={(e) => setShopId(e.target.value)} required>
                {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label>PIN
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                inputMode="numeric"
                autoComplete="current-password"
                maxLength="4"
                placeholder="••••"
                required
              />
            </label>
            <button className="btn primary">Unlock Shop Desk</button>
            {error && <p className="error">{error}</p>}
          </form>
        )}
      </main>
    );
  }

  return (
    <main className="section">
      <h1>{unlockedShop.name} — order queue</h1>
      <p className="muted">
        {shopOrders.length} orders · collected earnings {formatRupees(earnings)}
      </p>
      <div className="desk-actions">
        <button className="btn" onClick={loadOrders} disabled={ordersState === 'loading'}>
          {ordersState === 'loading' ? 'Refreshing…' : 'Refresh orders'}
        </button>
        <button className="btn" onClick={lock}>Lock Shop Desk</button>
      </div>
      {error && <p className="error">{error}</p>}
      {ordersState === 'loading' && <Loading label="Loading orders…" compact />}
      {ordersState === 'error' && (
        <p className="error">Could not load orders. Tap Refresh orders to try again.</p>
      )}
      {ordersState === 'ready' && shopOrders.length === 0 && (
        <EmptyState variant="orders">No orders yet. New student orders will appear here.</EmptyState>
      )}
      <div className="order-list">
        {shopOrders.map((order) => {
          const next = flow[flow.indexOf(order.status) + 1];
          return (
            <article className="card order-card" key={order.id}>
              <div>
                <h3>{order.code} · {order.fileName}</h3>
                <p>
                  {order.customerName} ({order.phone}) · {order.pages} pages
                  ({order.colourPages} colour) · {order.copies} copies · {order.paper}
                  {order.duplex ? ' · double-sided' : ''}
                </p>
                <p>Status: <strong>{order.status}</strong> · Total {formatRupees(order.total)}</p>
                {(order.fileDataUrl || order.fileUrl) ? (
                  <p>
                    <a
                      className="btn"
                      href={order.fileDataUrl || order.fileUrl}
                      download={order.fileName || 'document'}
                      {...(order.fileUrl ? { target: '_blank', rel: 'noreferrer' } : {})}
                    >
                      Download file
                    </a>
                  </p>
                ) : (
                  <p className="muted">
                    {backendMode === 'local'
                      ? 'File not stored on this device preview — live sync is needed for shop downloads.'
                      : 'File not available for download.'}
                  </p>
                )}
              </div>
              {next && (
                <div className="order-actions">
                  {next === 'Collected' && (
                    <input
                      placeholder="Customer OTP"
                      inputMode="numeric"
                      value={otpInputs[order.id] || ''}
                      onChange={(e) => setOtpInputs({ ...otpInputs, [order.id]: e.target.value })}
                    />
                  )}
                  <button className="btn primary" disabled={busy} onClick={() => moveOrder(order, next)}>
                    Mark {next}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}
