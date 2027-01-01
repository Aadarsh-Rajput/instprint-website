// Useful page content for student / vendor surfaces, in the previous
// website's language: straight white panels, hairline rows, plain lists.
// No decorative cards, no emojis. Content mirrors the old public home.
import { Icon } from './app-ui.jsx';
import { STATIONERY } from '../data/catalogue.js';
import { formatRupees } from '../utils/pricing.js';

const SERVICES = [
  ['Assignment print', 'Black & white, A4', (r) => `${formatRupees(r.bw)} / page`],
  ['Colour prints', 'Charts, diagrams, photos', (r) => `${formatRupees(r.colour)} / page`],
  ['Spiral binding', 'Project reports & records', (r) => formatRupees(r.binding)],
  ['Lamination', 'Certificates & ID copies', (r) => formatRupees(r.lamination)],
  ['Stapling', 'Assignments & records', () => 'Free'],
  ['Group printing', 'One order, clear bill split', (r) => `From ${formatRupees(r.bw)} / page`],
];

export function ServicesGrid({ rates, onPick }) {
  return (
    <section className="card fill-card">
      <h2>What do you want to print?</h2>
      <div className="fill-services">
        {SERVICES.map(([title, note, price]) => (
          <button key={title} type="button" className="fill-service" onClick={onPick}>
            <strong>{title}</strong>
            <small>{note}</small>
            <span>{price(rates)}</span>
          </button>
        ))}
      </div>
    </section>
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

export function StationeryTeaser({ overrides = {}, onPick }) {
  const from = (item) => Math.min(...item.variants
    .filter((v) => overrides[`${item.id}:${v.id}`]?.inStock !== false)
    .map((v) => overrides[`${item.id}:${v.id}`]?.price ?? v.price));
  return (
    <section className="card fill-card fill-half">
      <h2>Add stationery</h2>
      <p className="note fill-lead">Indian brands · joins your print total</p>
      <ul className="fill-rows fill-list">
        {STATIONERY.map((item) => (
          <li key={item.id}><span>{item.name}</span><strong>from {formatRupees(from(item))}</strong></li>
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
