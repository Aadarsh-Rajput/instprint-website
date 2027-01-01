// Useful page content for student / vendor surfaces, in the previous
// website's language: straight white panels, hairline rows, plain lists.
// No decorative cards, no emojis. Content mirrors the old public home.
import { Icon } from './app-ui.jsx';
import { mergeCatalogue } from '../data/catalogue.js';
import { formatRupees } from '../utils/pricing.js';

const SERVICES = [
  ['Assignment print', 'Black & white, A4', (r) => `${formatRupees(r.bw)} / page`],
  ['Colour prints', 'Charts, diagrams, photos', (r) => `${formatRupees(r.colour)} / page`],
  ['Spiral binding', 'Project reports & records', (r) => formatRupees(r.binding)],
  ['Lamination', 'Certificates & ID copies', (r) => formatRupees(r.lamination)],
  ['Stapling', 'Assignments & records', () => 'Free'],
  ['Group printing', 'One order, clear bill split', (r) => `From ${formatRupees(r.bw)} / page`],
];

const SERVICE_ICONS = [
  <><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></>,
  <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="m5 17 4.5-4.5 3 3L16 12l3 3" /></>,
  <><path d="M8 4h11v16H8z" /><path d="M8 7H5.5M8 11H5.5M8 15H5.5M8 19H5.5" /></>,
  <><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="8" y="8" width="8" height="8" rx="1" /></>,
  <><path d="M5 19V8a3 3 0 0 1 3-3h11M5 19h14M8 19v-6" /></>,
  <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 15.4c1.6.7 2.7 2.2 3.1 4.6" /></>,
];
const svgProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export function ServicesGrid({ rates, onPick }) {
  return (
    <section className="rich-section">
      <div className="section-head"><h2>What do you want to print?</h2></div>
      <div className="services-grid">
        {SERVICES.map(([title, note, price], i) => (
          <button key={title} type="button" className="service-card" onClick={onPick}>
            <span className="service-icon" aria-hidden="true"><svg {...svgProps}>{SERVICE_ICONS[i]}</svg></span>
            <span className="service-body"><strong>{title}</strong><span className="service-note">{note}</span></span>
            <span className="service-price">{price(rates)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const FEATURES = [
  ['Colour pages, counted', 'Colour pages are detected page by page, so B/W pages never cost the colour rate.', <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3M8.5 11h5M11 8.5v5" /></>],
  ['Exact price first', 'See the full total before you order. Pay at the shop, nothing extra at the counter.', <><path d="M6 3h12M6 8h12M9 13c6 0 6-5 0-5H6l6.5 13" /></>],
  ['OTP pickup', 'Track your order, walk in when it is Ready, collect with your pickup OTP.', <><circle cx="8" cy="15.5" r="4.5" /><path d="m11.2 12.3 8.3-8.3M17 6.5l2.5 2.5M14 9.5l2 2" /></>],
  ['Group bill split', 'Print together and keep every share clear before ordering.', <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 15.4c1.6.7 2.7 2.2 3.1 4.6" /></>],
  ['Track from anywhere', 'Placed, Accepted, Printing, Ready — status updates live on your phone.', <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>],
  ['Shop Desk queue', 'Owners see every order in one queue and move it from Placed to Ready.', <><path d="M4 10V4h16v6M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v7H6zM9 17.5h6" /></>],
];

export function FeaturesGrid() {
  return (
    <section className="rich-section">
      <div className="section-head"><h2>Built for campus printing</h2></div>
      <p className="section-sub mobile-sub">Students skip the queue. Shops get orders ready to print.</p>
      <div className="feature-grid">
        {FEATURES.map(([title, text, icon]) => (
          <article className="feature-item" key={title}>
            <span className="feature-icon" aria-hidden="true"><svg {...svgProps}>{icon}</svg></span>
            <h3>{title}</h3><p>{text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

// Old hero example order panel, reused on login / student / vendor.
export function ExamplePanel() {
  return (
    <div className="product-panel" role="img"
      aria-label="Example InstPrint order: DBMS Assignment PDF, 12 pages with 3 colour pages, total 138 rupees, ready to collect with OTP">
      <div className="product-panel-head" aria-hidden="true">
        <span className="product-panel-title">InstPrint order</span>
        <span className="product-panel-example">Example order</span>
      </div>
      <div className="product-file" aria-hidden="true">
        <span className="product-file-icon"><svg {...svgProps}><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4" /></svg></span>
        <span className="product-file-meta"><strong>DBMS_Assignment.pdf</strong><span>12 pages · 3 colour pages</span></span>
      </div>
      <p className="product-chips" aria-hidden="true"><span>A4</span><span>Single side</span><span>Stationery added</span></p>
      <dl className="product-lines" aria-hidden="true">
        <div><dt>B/W pages <span>9 × ₹2</span></dt><dd>₹18</dd></div>
        <div><dt>Colour pages <span>3 × ₹10</span></dt><dd>₹30</dd></div>
        <div><dt>Staple + 2-hole punching</dt><dd>Free</dd></div>
        <div><dt>Ring file + Cello pen</dt><dd>₹90</dd></div>
        <div className="product-total"><dt>Total</dt><dd>₹138</dd></div>
      </dl>
      <div className="product-status" aria-hidden="true">
        <span className="product-ready"><svg {...svgProps} strokeWidth="2.4"><path d="m4.5 12.5 5 5 10-11" /></svg>Ready to collect</span>
        <span className="product-otp"><small>OTP</small><strong>{'482913'.split('').map((d, i) => <span key={i} className="product-otp-digit" style={{ animationDelay: `${i * 90}ms` }}>{d}</span>)}</strong></span>
      </div>
    </div>
  );
}

export function RatesList({ rates, title = 'Shop rates' }) {
  const rows = [
    ['B/W print · A4', `${formatRupees(rates.bw)} / page`],
    ['B/W back-to-back · A4', `${formatRupees(Math.min(rates.bw, 1.5))} / side`],
    ['Colour print · A4', `${formatRupees(rates.colour)} / page`],
    ['A3 print', 'Double A4 rate'],
    ['Spiral binding', formatRupees(rates.binding)],
    ['Lamination', formatRupees(rates.lamination)],
    ['Staple & 2-hole punching', 'Free'],
  ];
  return (
    <section className="card fill-card fill-half">
      <h2>{title}</h2>
      <dl className="fill-rows">
        {rows.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <p className="note">Exact total is shown before you place the order. Pay at pickup.</p>
    </section>
  );
}

export function StationeryTeaser({ overrides = {}, customItems = [], onPick }) {
  const from = (item) => {
    const prices = item.variants
      .filter((v) => (overrides[`${item.id}:${v.id}`]?.inStock ?? v.inStock) !== false)
      .map((v) => overrides[`${item.id}:${v.id}`]?.price ?? v.price);
    return prices.length ? Math.min(...prices) : null;
  };
  return (
    <section className="card fill-card fill-half">
      <h2>Add stationery</h2>
      <p className="note fill-lead">Indian brands · joins your print total</p>
      <ul className="fill-rows fill-list">
        {mergeCatalogue(customItems).map((item) => (
          <li key={item.id}><span>{item.name}</span><strong>{from(item) === null ? 'Out of stock' : `from ${formatRupees(from(item))}`}</strong></li>
        ))}
      </ul>
      <button type="button" className="btn btn-dark btn-block" onClick={onPick}>
        Choose in Print <Icon name="arrow" size={17} />
      </button>
    </section>
  );
}

const STUDENT_STEPS = [
  ['Upload your file', 'PDF, Word or photo from your phone. Pages are counted for you.'],
  ['Check the price', 'Colour pages are detected page by page — B/W pages never cost the colour rate.'],
  ['Send it to the shop', 'Add stationery if you need it, then place the order. Pay at the counter.'],
  ['Collect with your OTP', 'When Orders shows Ready, walk in and give your pickup OTP.'],
];

const VENDOR_STEPS = [
  ['Order arrives', 'File, page count, colour pages and total are already calculated.'],
  ['Accept & download', 'Accept the order, download the file, check stationery lines.'],
  ['Print & mark Ready', 'Move it to Printing, then Ready. The student sees it live.'],
  ['Verify OTP', 'Take payment, enter the student OTP, hand over the printout.'],
];

export function HowSteps({ vendor = false }) {
  const steps = vendor ? VENDOR_STEPS : STUDENT_STEPS;
  return (
    <section className="card fill-card fill-half">
      <h2>How it works</h2>
      <ol className="fill-steps">
        {steps.map(([title, text], i) => (
          <li key={title}><span>{i + 1}</span><div><strong>{title}</strong><p>{text}</p></div></li>
        ))}
      </ol>
    </section>
  );
}

const STUDENT_FAQS = [
  ['How is the price calculated?', 'B/W and colour pages have different rates. Your PDF is checked page by page, so colour is charged only where colour is used. Binding, lamination and stationery are added only if you select them.'],
  ['When do I pay?', 'At the shop, when you collect. The exact total is shown before you place the order — nothing extra at the counter.'],
  ['How do I collect my order?', 'Open Orders. When the status shows Ready, go to the shop and tell them your pickup OTP. Do not share it before you reach the counter.'],
  ['Can our group print together?', 'Yes. One student places the order for the group and shares the total before ordering, so the bill split stays clear.'],
];

const VENDOR_FAQS = [
  ['When do I get paid?', 'The student pays at your counter when collecting. The total on the order card is the amount to take.'],
  ['How do I change prices?', 'Open Items. Print rates and every stationery price can be edited, and items can be marked out of stock. Students see the new prices in Print.'],
  ['What if I am closed?', 'Use the Open/Closed switch in Queue or Shop. Students see the shop as closed and their order waits until you open.'],
  ['How does pickup work?', 'Mark the order Ready. When the student arrives, ask for their pickup OTP and enter it here to complete the order.'],
];

export function FaqList({ vendor = false }) {
  const faqs = vendor ? VENDOR_FAQS : STUDENT_FAQS;
  return (
    <section className="card fill-card fill-half">
      <h2>Common questions</h2>
      <div className="fill-faq">
        {faqs.map(([q, a]) => (
          <details key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </div>
    </section>
  );
}

export function SummaryRows({ title, rows, note }) {
  return (
    <section className="card fill-card fill-half">
      <h2>{title}</h2>
      <dl className="fill-rows">
        {rows.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      {note && <p className="note">{note}</p>}
    </section>
  );
}

const STATUS_STEPS = ['Placed', 'Accepted', 'Printing', 'Ready', 'Collected'];
export function StatusTimeline({ current }) {
  const idx = STATUS_STEPS.indexOf(current);
  return (
    <section className="card fill-card fill-half status-timeline-card">
      <h2>Order status</h2>
      {current === 'Cancelled' ? (
        <ol className="status-timeline">
          <li className="current" aria-current="step">
            <span className="status-dot" aria-hidden="true">×</span>
            <span className="status-text"><strong>Cancelled</strong></span>
          </li>
        </ol>
      ) : (
        <ol className="status-timeline">
          {STATUS_STEPS.map((label, i) => (
            <li key={label} className={idx >= 0 && i < idx ? 'done' : i === idx ? 'current' : ''} aria-current={i === idx ? 'step' : undefined}>
              <span className="status-dot" aria-hidden="true">{idx >= 0 && i < idx ? '✓' : ''}</span>
              <span className="status-text"><strong>{label}</strong></span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
