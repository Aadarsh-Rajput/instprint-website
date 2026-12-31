import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { calculatePrice, formatRupees } from '../utils/pricing.js';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const RATES = { bw: 2, colour: 10, binding: 40, lamination: 30, staple: 5 };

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
  { title: 'Stapling', note: 'Assignments & records', price: '₹5', view: 'order',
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
  ['Collect with your OTP', 'Track the order here. When it shows Ready, go to the shop and give your pickup OTP.'],
];

const faqs = [
  ['How is the price calculated?', 'Black-and-white pages and colour pages have different rates. InstPrint checks your PDF page by page, so you only pay the colour rate for pages that actually use colour. Binding, lamination and stapling are added only if you select them.'],
  ['When do I pay?', 'At the shop, when you collect your printout. The exact total is shown before you place the order.'],
  ['How do I collect my order?', 'Track your order with the order code and your phone number. When the status shows Ready, go to the shop and tell them your pickup OTP.'],
  ['Can our group print together?', 'Yes. Create a group on the Groups page, share the group code, and add each member\'s pages and amount so the bill split is clear.'],
  ['I run a print shop. How do I join?', 'Open the Shops page, add your shop with your rates, timings and a 4-digit PIN. Then use Shop Desk to see orders, download files and update status.'],
];

// One IntersectionObserver, fade/rise once. Content is visible by default;
// the hidden state is added before paint only when IO exists and the user
// has not asked for reduced motion.
function useHomeMotion() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion() || !('IntersectionObserver' in window)) return undefined;
    const targets = [...root.querySelectorAll('.reveal')];
    const timers = [];
    const cleanupEl = (el) => {
      el.classList.remove('will-reveal', 'in');
      el.style.removeProperty('--reveal-delay');
    };
    targets.forEach((el) => {
      const siblings = el.parentElement
        ? [...el.parentElement.children].filter((c) => c.classList?.contains('reveal'))
        : [];
      const index = Math.max(0, siblings.indexOf(el));
      el.style.setProperty('--reveal-delay', `${Math.min(index, 4) * 40}ms`);
      el.classList.add('will-reveal');
    });
    let io;
    try {
      io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (!entry.isIntersecting && entry.boundingClientRect.bottom >= 0) return;
          io.unobserve(el);
          if (entry.boundingClientRect.bottom < 0) { cleanupEl(el); return; }
          el.classList.add('in');
          timers.push(setTimeout(() => cleanupEl(el), 700));
        });
      }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
    } catch {
      targets.forEach(cleanupEl);
      return undefined;
    }
    targets.forEach((el) => io.observe(el));
    return () => { io.disconnect(); timers.forEach(clearTimeout); targets.forEach(cleanupEl); };
  }, []);
  return ref;
}

function AnimatedAmount({ value }) {
  const [shown, setShown] = useState(value);
  const [pop, setPop] = useState(false);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current; const to = value; prev.current = value;
    if (from === to || prefersReducedMotion()) { setShown(to); return undefined; }
    setPop(true);
    const popTimer = setTimeout(() => setPop(false), 400);
    let raf; const start = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - start) / 360);
      setShown(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(popTimer); };
  }, [value]);
  return <span className={pop ? 'amount-pop' : undefined}>{formatRupees(shown)}</span>;
}

function Stepper({ label, value, onChange, min = 0, max = 500 }) {
  const clamp = (n) => Math.min(max, Math.max(min, n));
  return (
    <div className="stepper-row">
      <span className="stepper-label">{label}</span>
      <div className="stepper">
        <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min}
          onClick={() => onChange(clamp(value - 1))}>−</button>
        <span className="stepper-value" key={value}>{value}</span>
        <button type="button" aria-label={`Increase ${label}`} disabled={value >= max}
          onClick={() => onChange(clamp(value + 1))}>+</button>
      </div>
    </div>
  );
}

function PriceCalculator({ setView }) {
  const [pages, setPages] = useState(40);
  const [colour, setColour] = useState(3);
  const [copies, setCopies] = useState(1);
  const [binding, setBinding] = useState(true);
  const price = useMemo(
    () => calculatePrice({ pages, colourPages: colour, copies, options: { binding }, rates: RATES }),
    [pages, colour, copies, binding],
  );
  const allColourTotal = useMemo(
    () => calculatePrice({ pages, colourPages: pages, copies, options: { binding }, rates: RATES }).total,
    [pages, copies, binding],
  );
  const savings = allColourTotal - price.total;
  return (
    <div className="calc-card reveal">
      <div className="calc-controls">
        <Stepper label="Total pages" value={pages} min={1} onChange={(n) => { setPages(n); if (colour > n) setColour(n); }} />
        <Stepper label="Colour pages" value={colour} max={pages} onChange={setColour} />
        <Stepper label="Copies" value={copies} min={1} max={20} onChange={setCopies} />
        <div className={binding ? 'stepper-row binding-row on' : 'stepper-row binding-row'}>
          <span className="stepper-label">Spiral binding <small>+₹40</small></span>
          <button
            type="button" role="switch" aria-checked={binding} aria-label="Spiral binding"
            className={binding ? 'toggle on' : 'toggle'} onClick={() => setBinding(!binding)}
          >
            <span className="toggle-knob" />
          </button>
        </div>
      </div>
      <div className="calc-result">
        <ul className="calc-lines">
          <li><span>{price.bwPages} B/W pages × ₹2</span><span>{formatRupees(price.bwPages * RATES.bw)}</span></li>
          <li><span>{price.colourPages} colour pages × ₹10</span><span>{formatRupees(price.colourPages * RATES.colour)}</span></li>
          {binding && <li><span>Spiral binding</span><span>{formatRupees(RATES.binding)}</span></li>}
          {copies > 1 && <li><span>× {copies} copies</span><span>{formatRupees(price.perCopy)} each</span></li>}
        </ul>
        <p className="calc-total"><span>Total</span><strong><AnimatedAmount value={price.total} /></strong></p>
        {savings > 0 && (
          <p className="calc-savings">
            Colour scan saves you <strong>{formatRupees(savings)}</strong> vs printing
            all {pages} pages in colour ({formatRupees(allColourTotal)}).
          </p>
        )}
        <button className="btn primary big block" onClick={() => setView('order')}>Order at this price <span className="btn-arrow" aria-hidden="true">→</span></button>
        <p className="hint calc-hint">Usual campus rates. Your shop total is confirmed before ordering.</p>
      </div>
    </div>
  );
}

// Straight product UI panel: the order, priced and ready. Example data,
// labelled as such; numbers right-aligned like a real receipt.
function ProductPanel() {
  return (
    <div className="product-panel hero-anim" style={{ animationDelay: '120ms' }} role="img"
      aria-label="Example InstPrint order: DBMS Assignment PDF, 12 pages with 3 colour pages, total 88 rupees, ready to collect with OTP 4821">
      <div className="product-panel-head" aria-hidden="true">
        <span className="product-panel-title">InstPrint order</span>
        <span className="product-panel-example">Example order</span>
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
      <dl className="product-lines" aria-hidden="true">
        <div><dt>B/W pages <span>9 × ₹2</span></dt><dd>₹18</dd></div>
        <div><dt>Colour pages <span>3 × ₹10</span></dt><dd>₹30</dd></div>
        <div><dt>Spiral binding</dt><dd>₹40</dd></div>
        <div className="product-total"><dt>Total</dt><dd>₹88</dd></div>
      </dl>
      <div className="product-status" aria-hidden="true">
        <span className="product-ready">
          <svg {...iconProps} strokeWidth="2.4"><path d="m4.5 12.5 5 5 10-11" /></svg>
          Ready to collect
        </span>
        <span className="product-otp"><small>OTP</small><strong>4821</strong></span>
      </div>
    </div>
  );
}

export default function Home({ setView }) {
  const rootRef = useHomeMotion();
  return (
    <main ref={rootRef} className="home">
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <h1 className="hero-anim">From PDF to paper. Fast.</h1>
            <p className="hero-sub hero-anim" style={{ animationDelay: '60ms' }}>
              Upload your assignment from your phone, see the exact price, skip
              the queue, and collect from your campus shop with an OTP.
            </p>
            <div className="hero-cta-actions hero-anim" style={{ animationDelay: '120ms' }}>
              <button className="btn primary big" onClick={() => setView('order')}>Upload &amp; print <span className="btn-arrow" aria-hidden="true">→</span></button>
              <button className="btn big outline-dark" onClick={() => setView('shops')}>View shops &amp; rates</button>
            </div>
            <p className="hero-rates hero-anim" style={{ animationDelay: '180ms' }}>
              <span>B/W <strong>₹2</strong>/page</span>
              <span>Colour <strong>₹10</strong>/page</span>
              <span>Binding <strong>₹40</strong></span>
            </p>
          </div>
          <ProductPanel />
        </div>
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>What do you want to print?</h2>
          <button className="text-link" onClick={() => setView('shops')}>All shops &amp; rates <span aria-hidden="true">→</span></button>
        </div>
        <div className="services-grid">
          {services.map((s) => (
            <button key={s.title} className="service-card reveal" onClick={() => setView(s.view)}>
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
        <div className="section-head reveal"><h2>Built for campus printing</h2></div>
        <div className="feature-grid">
          {features.map((f) => (
            <article className="feature-item reveal" key={f.title}>
              <span className="feature-icon" aria-hidden="true"><svg {...iconProps}>{f.icon}</svg></span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head reveal"><h2>See your exact price</h2></div>
        <p className="section-sub reveal">
          A 40-page report with only 3 colour pages should not cost colour rate
          for all 40. Try it:
        </p>
        <PriceCalculator setView={setView} />
      </section>

      <section className="section">
        <div className="section-head reveal"><h2>How it works</h2></div>
        <ol className="steps-list">
          {steps.map(([title, text], i) => (
            <li className="step-row reveal" key={title}>
              <span className="step-num">{i + 1}</span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="band-solid">
        <div className="band-inner reveal">
          <h2>Run a print shop near campus?</h2>
          <p className="lead">
            Add your shop with your own rates and timings. Orders arrive with the
            file, page count and total already calculated. Mark Printing, then
            Ready, and hand over against the customer OTP.
          </p>
          <div className="hero-actions">
            <button className="btn on-dark big" onClick={() => setView('shops')}>Add your shop <span className="btn-arrow" aria-hidden="true">→</span></button>
            <button className="btn outline-dark big" onClick={() => setView('desk')}>Open Shop Desk</button>
          </div>
        </div>
      </section>

      <section className="section faq-section">
        <div className="faq-layout">
          <div className="faq-intro reveal">
            <h2>Common questions</h2>
            <p>Price, payment, pickup and group printing — short answers before you order.</p>
            <div className="faq-help">
              <h3>Still stuck?</h3>
              <p>Track your order with your order code, or check campus shops and rates first.</p>
              <div className="faq-help-actions">
                <button className="btn on-dark" onClick={() => setView('track')}>Track your order</button>
                <button className="btn outline-dark" onClick={() => setView('shops')}>View shops</button>
              </div>
            </div>
          </div>
          <div className="faq-list">
            {faqs.map(([q, a]) => (
              <details className="reveal" key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
