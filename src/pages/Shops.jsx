import { useEffect, useState } from 'react';
import { addItem, listItems } from '../services/store.js';
import { formatRupees } from '../utils/pricing.js';

export default function Shops() {
  const [shops, setShops] = useState([]);
  const [form, setForm] = useState({
    name: '', location: '', phone: '', pin: '',
    bw: 2, colour: 10, binding: 40, lamination: 30, staple: 5,
  });
  const [message, setMessage] = useState('');

  const load = () => listItems('shops').then(setShops);
  useEffect(load, []);

  async function addShop(event) {
    event.preventDefault();
    await addItem('shops', {
      name: form.name, location: form.location, phone: form.phone,
      pin: form.pin, open: true,
      rates: {
        bw: Number(form.bw), colour: Number(form.colour),
        binding: Number(form.binding), lamination: Number(form.lamination),
        staple: Number(form.staple),
      },
    });
    setMessage('Shop added. Use your PIN on the Shop Desk page to see incoming orders.');
    load();
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <main className="section">
      <h1>Campus print shops</h1>
      {shops.length === 0 && <p className="muted">No shops have joined yet. Add the first one below.</p>}
      <div className="grid three">
        {shops.map((shop) => (
          <article className="card" key={shop.id}>
            <h3>{shop.name}</h3>
            <p className="muted">{shop.location}</p>
            <p>{shop.open ? 'Open now' : 'Closed'}</p>
            <table className="rate-table">
              <tbody>
                <tr><td>B/W page</td><td>{formatRupees(shop.rates.bw)}</td></tr>
                <tr><td>Colour page</td><td>{formatRupees(shop.rates.colour)}</td></tr>
                <tr><td>Binding</td><td>{formatRupees(shop.rates.binding)}</td></tr>
                <tr><td>Lamination</td><td>{formatRupees(shop.rates.lamination)}</td></tr>
              </tbody>
            </table>
          </article>
        ))}
      </div>

      <section className="section narrow">
        <h2>Add your print shop</h2>
        <form onSubmit={addShop} className="form">
          <label>Shop name<input value={form.name} onChange={set('name')} required /></label>
          <label>Location<input value={form.location} onChange={set('location')} placeholder="Near main gate" required /></label>
          <label>Phone<input value={form.phone} onChange={set('phone')} inputMode="tel" /></label>
          <div className="form-row">
            <label>B/W rate (₹)<input type="number" min="0" value={form.bw} onChange={set('bw')} /></label>
            <label>Colour rate (₹)<input type="number" min="0" value={form.colour} onChange={set('colour')} /></label>
            <label>Binding (₹)<input type="number" min="0" value={form.binding} onChange={set('binding')} /></label>
          </div>
          <div className="form-row">
            <label>Lamination (₹)<input type="number" min="0" value={form.lamination} onChange={set('lamination')} /></label>
            <label>Staple (₹)<input type="number" min="0" value={form.staple} onChange={set('staple')} /></label>
            <label>Shop Desk PIN<input value={form.pin} onChange={set('pin')} minLength="4" required /></label>
          </div>
          <button className="btn primary">Add shop</button>
          {message && <p className="muted">{message}</p>}
        </form>
      </section>
    </main>
  );
}
