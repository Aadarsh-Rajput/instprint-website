import { useEffect, useState } from 'react';
import { listItems, updateItem } from '../services/store.js';
import { formatRupees } from '../utils/pricing.js';

const flow = ['Placed', 'Accepted', 'Printing', 'Ready', 'Collected'];

export default function ShopDesk() {
  const [shops, setShops] = useState([]);
  const [shopId, setShopId] = useState('');
  const [pin, setPin] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [orders, setOrders] = useState([]);
  const [otpInputs, setOtpInputs] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    listItems('shops').then((items) => {
      setShops(items);
      if (items[0]) setShopId(items[0].id);
    });
  }, []);

  const shop = shops.find((s) => s.id === shopId);
  const shopOrders = orders
    .filter((o) => o.shopId === shopId)
    .sort((a, b) => b.createdAt - a.createdAt);
  const earnings = shopOrders
    .filter((o) => o.status === 'Collected')
    .reduce((sum, o) => sum + o.total, 0);

  async function unlock(event) {
    event.preventDefault();
    if (!shop || pin !== shop.pin) {
      setError('Wrong PIN for this shop.');
      return;
    }
    setError('');
    setUnlocked(true);
    setOrders(await listItems('orders'));
  }

  async function moveOrder(order, nextStatus) {
    if (nextStatus === 'Collected' && otpInputs[order.id] !== order.otp) {
      setError(`Enter the correct pickup OTP for order ${order.code} before marking collected.`);
      return;
    }
    setError('');
    await updateItem('orders', order.id, { status: nextStatus });
    setOrders(await listItems('orders'));
  }

  if (!unlocked) {
    return (
      <main className="section narrow">
        <h1>Shop Desk</h1>
        <p className="muted">For print shop owners: unlock with the PIN you set when adding your shop.</p>
        <form onSubmit={unlock} className="form">
          <label>Shop
            <select value={shopId} onChange={(e) => setShopId(e.target.value)} required>
              {shops.length === 0 && <option value="">No shops yet</option>}
              {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label>PIN<input type="password" value={pin} onChange={(e) => setPin(e.target.value)} required /></label>
          <button className="btn primary">Unlock Shop Desk</button>
          {error && <p className="error">{error}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="section">
      <h1>{shop.name} — order queue</h1>
      <p className="muted">{shopOrders.length} orders · collected earnings {formatRupees(earnings)}</p>
      {error && <p className="error">{error}</p>}
      {shopOrders.length === 0 && <p className="muted">No orders yet. New student orders will appear here.</p>}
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
                {order.fileUrl && <a href={order.fileUrl} target="_blank" rel="noreferrer">Download document</a>}
              </div>
              {next && (
                <div className="order-actions">
                  {next === 'Collected' && (
                    <input
                      placeholder="Customer OTP"
                      value={otpInputs[order.id] || ''}
                      onChange={(e) => setOtpInputs({ ...otpInputs, [order.id]: e.target.value })}
                    />
                  )}
                  <button className="btn primary" onClick={() => moveOrder(order, next)}>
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
