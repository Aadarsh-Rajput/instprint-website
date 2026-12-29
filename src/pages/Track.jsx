import { useState } from 'react';
import { listItems } from '../services/store.js';
import { formatRupees } from '../utils/pricing.js';

const flow = ['Placed', 'Accepted', 'Printing', 'Ready', 'Collected'];

export default function Track() {
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  async function track(event) {
    event.preventDefault();
    const orders = await listItems('orders');
    const found = orders.find(
      (o) => o.code.toUpperCase() === code.trim().toUpperCase() && o.phone === phone.trim(),
    );
    setOrder(found || null);
    setError(found ? '' : 'No order found for that code and phone number.');
  }

  return (
    <main className="section narrow">
      <h1>Track your order</h1>
      <form onSubmit={track} className="form">
        <label>Order code<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="IP-XXXXX" required /></label>
        <label>Phone number<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" required /></label>
        <button className="btn primary">Track</button>
        {error && <p className="error">{error}</p>}
      </form>

      {order && (
        <div className="card">
          <h3>{order.fileName}</h3>
          <p>{order.shopName} · {order.pages} pages · {order.copies} copies · {formatRupees(order.total)}</p>
          <ol className="status-flow">
            {flow.map((step) => (
              <li key={step} className={flow.indexOf(step) <= flow.indexOf(order.status) ? 'done' : ''}>
                {step}
              </li>
            ))}
          </ol>
          {order.status === 'Ready' && <p><strong>Ready for pickup.</strong> Show your OTP at the shop.</p>}
        </div>
      )}
    </main>
  );
}
