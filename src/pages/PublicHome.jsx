// Public home: previous design, minus the ordering sections. Calculator,
// stationery and upload live only inside the student app (#/app/print);
// this page explains InstPrint and opens the student / vendor logins.
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';

const iconProps = {
  viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8',
  strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
};

const services = [
  { title: 'Assignment print', note: 'Black & white, A4', price: '₹2 / page', view: 'order',
    icon: <><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></> },
  { title: 'Colour prints', note: 'Charts, diagrams, photos', price: '₹10 / page', view: 'order',
    icon: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="m5 17 4.5-4.5 3 3L16 12l3 3" /></> },
  { title: 'Spiral binding', note: 'Project reports & records', price: '₹40', view: 'order',
    icon: <><path d="M8 4h11v16H8z" /><path d="M8 7H5.5M8 11H5.5M8 15H5.5M8 19H5.5" /></> },
  { title: 'Lamination', note: 'Certificates & ID copies', price: '₹30', view: 'order',
    icon: <><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="8" y="8" width="8" height="8" rx="1" /></> },
  { title: 'Stapling', note: 'Assignments & records', price: 'Free', view: 'order',
    icon: <><path d="M5 19V8a3 3 0 0 1 3-3h11M5 19h14M8 19v-6" /></> },
  { title: 'Group printing', note: 'One code, clear bill split', price: 'From ₹2 / page', view: 'groups',
    icon: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 15.4c1.6.7 2.7 2.2 3.1 4.6" /></> },
];

const features = [
  { title: 'Colour pages, counted', text: 'Colour pages are detected page by page, so B/W pages never cost the colour rate.',
    icon: <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3M8.5 11h5M11 8.5v5" /></> },
  { title: 'Exact price first', text: 'See the full total before you order. Pay at the shop, nothing extra at the counter.',
    icon: <><path d="M6 3h12M6 8h12M9 13c6 0 6-5 0-5H6l6.5 13" /></> },
  { title: 'OTP pickup', text: 'Track your order here, walk in when it is Ready, collect with your pickup OTP.',
    icon: <><circle cx="8" cy="15.5" r="4.5" /><path d="m11.2 12.3 8.3-8.3M17 6.5l2.5 2.5M14 9.5l2 2" /></> },
  { title: 'Group bill split', text: 'Print together with one group code. Everyone sees their own share before ordering.',
    icon: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 15.4c1.6.7 2.7 2.2 3.1 4.6" /></> },
  { title: 'Track from anywhere', text: 'Check your order status with your order code and phone number, no account needed.',
    icon: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></> },
  { title: 'Shop Desk queue', text: 'Owners see every order in one queue and move it from Placed to Ready.',
    icon: <><path d="M4 10V4h16v6M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v7H6zM9 17.5h6" /></> },
];

const steps = [
  ['Upload your file', 'Choose your assignment PDF or photo from your phone. InstPrint counts the pages for you.'],
  ['Check the price', 'Colour pages are detected page by page, so you pay the colour rate only where colour is actually used.'],
  ['Send it to the shop', 'Choose a campus print shop and place the order. You pay at the shop when you collect.'],
  ['Collect with your OTP', 'Track the order in the student app. When it shows Ready, go to the shop and give your pickup OTP.'],
];

const faqs = [
  ['How is the price calculated?', 'Black-and-white pages and colour pages have different rates. InstPrint checks your PDF page by page, so you only pay the colour rate for pages that actually use colour. Binding, lamination and stapling are added only if you select them.'],
  ['When do I pay?', 'At the shop, when you collect your printout. The exact total is shown before you place the order.'],
  ['How do I collect my order?', 'Open Orders in the student app. When the status shows Ready, go to the shop and tell them your pickup OTP.'],
  ['Can our group print together?', 'Yes. One student places the order for the group and shares the total before ordering, so the bill split stays clear.'],
  ['I run a print shop. How do I join?', 'Open Vendor login, set your rates, timings and stationery items. Orders arrive in your queue with the file, page count and total already calculated.'],
];

// Straight product UI panel: the order, priced and ready. Example data,
// labelled as such; numbers right-aligned like a real receipt.
function ProductPanel() {
  return (
    <div className="product-panel hero-anim" style={{ animationDelay: '120ms' }} role="img"
      aria-label="InstPrint order: DBMS Assignment PDF, 12 pages with 3 colour pages, A4 single side, staple and 2-hole punching free, ring file and Cello Butterflow pen added, total 138 rupees, ready to collect with OTP 482913">
      <div className="product-panel-head" aria-hidden="true">
        <span className="product-panel-title">InstPrint order</span>
        <span className="product-panel-example">Order</span>
      </div>
      <div className="product-file" aria-hidden="true">
        <span className="product-file-icon">
          <svg {...iconProps}><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4" /></svg>
        </span>
        <span className="product-file-meta">
          <strong>DBMS_Assignment.pdf</strong>
          <span>12 pages · 3 colour pages</span>
        </span>
      </div>
      <p className="product-chips" aria-hidden="true">
        <span>A4</span><span>Single side</span><span>Stationery added</span>
      </p>
      <dl className="product-lines" aria-hidden="true">
        <div><dt>B/W pages <span>9 × ₹2</span></dt><dd>₹18</dd></div>
        <div><dt>Colour pages <span>3 × ₹10</span></dt><dd>₹30</dd></div>
        <div><dt>Staple + 2-hole punching</dt><dd>Free</dd></div>
        <div><dt>Ring file + Cello pen</dt><dd>₹90</dd></div>
        <div className="product-total"><dt>Total</dt><dd>₹138</dd></div>
      </dl>
      <div className="product-status" aria-hidden="true">
        <span className="product-ready">
          <svg {...iconProps} strokeWidth="2.4"><path d="m4.5 12.5 5 5 10-11" /></svg>
          Ready to collect
        </span>
        <span className="product-otp"><small>OTP</small><strong>{'482913'.split('').map((d, i) => <span key={i} className="product-otp-digit" style={{ animationDelay: `${i * 90}ms` }}>{d}</span>)}</strong></span>
      </div>
    </div>
  );
}


export default function PublicHome({ go }) {
  // Old header/footer speak in views; map them onto the new surfaces.
  const setView = (view) => go({
    home: '#/', order: '#/app/print', shops: '#/app', track: '#/app/orders',
    groups: '#/app', desk: '#/partner',
  }[view] || '#/');
  return (
    <>
      <Header view="home" setView={setView} />
      <main className="home">
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="hero-eyebrow hero-anim">Campus printing, without the queue</p>
              <h1 className="hero-anim">From PDF to paper. Fast.</h1>
              <p className="hero-sub hero-anim" style={{ animationDelay: '60ms' }}>
                Upload from your phone, see the exact price, and collect from
                your campus shop with an OTP. No queue, no surprises.
              </p>
              <div className="hero-cta-actions hero-anim" style={{ animationDelay: '120ms' }}>
                <button className="btn primary big" onClick={() => go('#/app')}>Student login <span className="btn-arrow" aria-hidden="true">→</span></button>
                <button className="btn big outline-dark" onClick={() => go('#/partner')}>Vendor login</button>
              </div>
              <p className="hero-rates hero-anim" style={{ animationDelay: '180ms' }}>
                <span>B/W <strong>₹2</strong>/page</span>
                <span>Colour <strong>₹10</strong>/page</span>
                <span>Binding <strong>₹40</strong></span>
                <span>Lamination <strong>₹30</strong></span>
                <span>Stationery from <strong>₹5</strong></span>
                <span>Staple &amp; punching <strong>Free</strong></span>
              </p>
              <p className="hero-note hero-anim" style={{ animationDelay: '240ms' }}>
                <svg {...iconProps} strokeWidth="2.4" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11" /></svg>
                <span>Staple &amp; punching are free — upload once, see the total, and pay only when you collect.</span>
              </p>
            </div>
            <ProductPanel />
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <h2>What do you want to print?</h2>
            <button className="text-link" onClick={() => go('#/app')}>Student login <span aria-hidden="true">→</span></button>
          </div>
          <div className="services-grid">
            {services.map((s) => (
              <button key={s.title} className="service-card" onClick={() => go('#/app/print')}>
                <span className="service-icon" aria-hidden="true"><svg {...iconProps}>{s.icon}</svg></span>
                <span className="service-body">
                  <strong>{s.title}</strong>
                  <span className="service-note">{s.note}</span>
                </span>
                <span className="service-price">{s.price}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head"><h2>Built for campus printing</h2></div>
          <p className="section-sub mobile-sub">Students skip the queue. Shops get orders ready to print.</p>
          <div className="feature-grid">
            {features.map((f) => (
              <article className="feature-item" key={f.title}>
                <span className="feature-icon" aria-hidden="true"><svg {...iconProps}>{f.icon}</svg></span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head"><h2>How it works</h2></div>
          <p className="section-sub mobile-sub">Four steps, from your phone to the shop counter.</p>
          <ol className="steps-list">
            {steps.map(([title, text], i) => (
              <li className="step-row" key={title}>
                <span className="step-num">{i + 1}</span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section className="band-solid">
          <div className="band-inner">
            <h2>Run a print shop near campus?</h2>
            <p className="lead">
              Add your shop with your own rates and timings. Orders arrive with the
              file, page count and total already calculated. Mark Printing, then
              Ready, and hand over against the customer OTP.
            </p>
            <div className="hero-actions">
              <button className="btn on-dark big" onClick={() => go('#/partner')}>Vendor login <span className="btn-arrow" aria-hidden="true">→</span></button>
            </div>
          </div>
        </section>

        <section className="section faq-section">
          <div className="faq-layout">
            <div className="faq-intro">
              <h2>Common questions</h2>
              <p>Price, payment, pickup and group printing — short answers before you order.</p>
            </div>
            <div className="faq-list">
              {faqs.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer setView={setView} />
    </>
  );
}
