const steps = [
  ['1. Upload your file', 'Add your assignment PDF or photo from your phone. InstPrint counts the pages and finds the colour pages automatically.'],
  ['2. See the exact price', 'Choose copies, single or double side, binding or lamination. The price is calculated from the shop rates before you order — no surprises at the counter.'],
  ['3. Collect with OTP', 'The shop prints your order and updates the status. When it is ready, collect it by showing your pickup OTP.'],
];

const faqs = [
  ['How is the price calculated?', 'Black-and-white pages and colour pages have different rates. InstPrint scans your PDF page by page, so you only pay the colour rate for pages that actually use colour.'],
  ['Do I need to stand in the shop queue?', 'No. Send the order from anywhere, track its status, and come only when it shows Ready.'],
  ['Can our group print together?', 'Yes. Create a group, share the group code, and everyone adds their file. The bill is split per member.'],
  ['I run a print shop. How do I join?', 'Open the Shops page, add your shop with your rates and a PIN, then use Shop Desk to manage incoming orders.'],
];

export default function Home({ setView }) {
  return (
    <main>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Campus printing, without the queue</p>
          <h1>Print from your phone. Collect when it is ready.</h1>
          <p className="lead">
            Upload your assignment, let InstPrint find the colour pages and calculate the
            exact price, send it to a campus print shop, and collect with an OTP.
          </p>
          <div className="hero-actions">
            <button className="btn primary" onClick={() => setView('order')}>Start a print order</button>
            <button className="btn" onClick={() => setView('shops')}>Find a shop</button>
          </div>
          <ul className="hero-points">
            <li>Exact page-wise price</li>
            <li>Live order status</li>
            <li>OTP-verified pickup</li>
          </ul>
        </div>
        <img
          className="hero-photo"
          src="https://images.unsplash.com/photo-1562564055-71e051d33c19?w=1200&q=80&auto=format&fit=crop"
          alt="Two people reviewing printed documents at a table"
        />
      </section>

      <section className="section">
        <h2>How it works</h2>
        <div className="grid three">
          {steps.map(([title, text]) => (
            <article className="card" key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section split">
        <img
          src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&q=80&auto=format&fit=crop"
          alt="Students working together on a laptop"
        />
        <div>
          <h2>Typical campus rates</h2>
          <p>Every shop sets its own rates. A typical shop charges:</p>
          <table className="rate-table">
            <tbody>
              <tr><td>Black &amp; white page</td><td>₹2</td></tr>
              <tr><td>Colour page</td><td>₹10</td></tr>
              <tr><td>Spiral binding</td><td>₹40</td></tr>
              <tr><td>Lamination</td><td>₹30</td></tr>
              <tr><td>Stapling</td><td>₹5</td></tr>
            </tbody>
          </table>
          <button className="btn primary" onClick={() => setView('order')}>Check my document price</button>
        </div>
      </section>

      <section className="section">
        <h2>Common questions</h2>
        <div className="faq-list">
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
