import { useEffect, useMemo, useRef, useState } from 'react';
import { calculatePrice, formatRupees } from '../utils/pricing.js';

const RATES = { bw: 2, colour: 10, binding: 40, lamination: 30, staple: 5 };

const services = [
  {
    title: 'Assignment print', note: 'Black & white, A4', price: '₹2 / page', view: 'order',
    img: 'photo-1434030216411-0b793f4b4173', alt: 'Student writing assignment notes at a desk',
  },
  {
    title: 'Colour prints', note: 'Charts, diagrams, photos', price: '₹10 / page', view: 'order',
    img: 'photo-1561070791-2526d30994b5', alt: 'Printed colour charts and colour swatches',
  },
  {
    title: 'Spiral binding', note: 'Project reports & records', price: '₹40', view: 'order',
    img: 'photo-1512820790803-83ca734da794', alt: 'Bound books and reports stacked together',
  },
  {
    title: 'Lamination', note: 'Certificates & ID copies', price: '₹30', view: 'order',
    img: 'photo-1456513080510-7bf3a84b82f8', alt: 'Printed notes and documents on a desk',
  },
  {
    title: 'Group printing', note: 'One code, clear bill split', price: 'From ₹2 / page', view: 'groups',
    img: 'photo-1522202176988-66273c2fd55f', alt: 'Students on campus working together with printed notes',
  },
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

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const els = root.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

// Tweens the displayed amount so price changes feel alive.
function AnimatedAmount({ value }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current; const to = value; prev.current = value;
    if (from === to) { setShown(to); return undefined; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(to); return undefined; }
    let raf; const start = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - start) / 420);
      setShown(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{formatRupees(shown)}</>;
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
  return (
    <div className="calc-card reveal">
      <div className="calc-controls">
        <Stepper label="Total pages" value={pages} min={1} onChange={(n) => { setPages(n); if (colour > n) setColour(n); }} />
        <Stepper label="Colour pages" value={colour} max={pages} onChange={setColour} />
        <Stepper label="Copies" value={copies} min={1} max={20} onChange={setCopies} />
        <div className="stepper-row">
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
        <button className="btn primary big block" onClick={() => setView('order')}>Order at this price</button>
        <p className="hint calc-hint">Usual campus rates. Your shop total is confirmed before ordering.</p>
      </div>
    </div>
  );
}

// Animated printer illustration: paper slides out, status cycles.
// Generic process illustration only — no order data.
function PrinterAnimation() {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setStage((s) => (s + 1) % 3), 1600);
    return () => clearInterval(timer);
  }, []);
  const labels = ['Uploaded', 'Printing', 'Ready to collect'];
  return (
    <div className="printer-anim" aria-hidden="true">
      <svg viewBox="0 0 220 190" className="printer-svg">
        <rect className="printer-sheet-in" x="70" y="8" width="80" height="52" rx="4" />
        <rect className="printer-body" x="35" y="52" width="150" height="62" rx="14" />
        <rect className="printer-slot" x="55" y="98" width="110" height="8" rx="4" />
        <circle className={`printer-light${stage === 2 ? ' ready' : ''}`} cx="162" cy="70" r="6" />
        <g className={`printer-sheet-out stage-${stage}`}>
          <rect x="62" y="106" width="96" height="72" rx="4" />
          <line x1="74" y1="124" x2="146" y2="124" />
          <line x1="74" y1="138" x2="146" y2="138" />
          <line x1="74" y1="152" x2="122" y2="152" />
        </g>
      </svg>
      <div className="printer-status">
        {labels.map((label, i) => (
          <span key={label} className={i <= stage ? 'printer-chip done' : 'printer-chip'}>
            <span className="printer-dot" />{label}
          </span>
        ))}
      </div>
    </div>
  );
}

// Hero phone mockup: a generic, illustrative InstPrint order flow.
// It shows the product itself instead of generic stock media.
const HERO_PHOTO = 'https://images.pexels.com/photos/7014408/pexels-photo-7014408.jpeg?auto=compress&cs=tinysrgb&w=640';
const PHONE_STAGES = ['Upload', 'Smart scan', 'Price', 'Printing', 'Ready'];

function PhoneTotal() {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(88);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - start) / 950);
      setShown(Math.round(88 * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <>{formatRupees(shown)}</>;
}

function PhoneStage({ stage }) {
  if (stage === 0) {
    return (
      <div className="phone-stage" key="upload">
        <p className="phone-eyebrow">New print order</p>
        <h3>Upload your file</h3>
        <div className="phone-upload-box">
          <span className="phone-upload-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V5m0 0 4 4m-4-4L8 9" /><path d="M4 20h16" /></svg>
          </span>
          <strong>Tap to upload PDF</strong>
          <span>Assignment, notes or project report</span>
        </div>
        <div className="phone-file-row">
          <span className="phone-pdf-badge">PDF</span>
          <span className="phone-file-meta">
            <strong>DBMS_Assignment.pdf</strong>
            <span>Uploading securely…</span>
          </span>
        </div>
        <div className="phone-progress"><span className="phone-progress-fill upload-fill" /></div>
        <p className="phone-note">We count every page for you.</p>
      </div>
    );
  }
  if (stage === 1) {
    const colourPages = new Set([1, 5, 9]);
    return (
      <div className="phone-stage" key="scan">
        <p className="phone-eyebrow">Smart scan</p>
        <h3>Checking colour pages</h3>
        <div className="phone-scan-grid">
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              className={colourPages.has(i) ? 'phone-thumb colour' : 'phone-thumb'}
              style={{ animationDelay: `${i * 55}ms` }}
            >
              <i /><i /><i />
            </span>
          ))}
          <span className="phone-scan-beam" />
        </div>
        <div className="phone-result-card">
          <strong>12 pages · 3 colour pages found</strong>
          <span>Pay colour rate only on pages 2, 6 and 10.</span>
        </div>
      </div>
    );
  }
  if (stage === 2) {
    return (
      <div className="phone-stage" key="price">
        <p className="phone-eyebrow">Exact price</p>
        <h3>No counter surprises</h3>
        <ul className="phone-price-lines">
          <li><span>9 B/W pages × ₹2</span><strong>₹18</strong></li>
          <li><span>3 colour pages × ₹10</span><strong>₹30</strong></li>
          <li><span>Spiral binding</span><strong>₹40</strong></li>
        </ul>
        <div className="phone-total-row">
          <span>Total</span>
          <strong><PhoneTotal /></strong>
        </div>
        <span className="phone-action">Place order</span>
        <p className="phone-note">Pay at the shop when you collect.</p>
      </div>
    );
  }
  if (stage === 3) {
    return (
      <div className="phone-stage phone-stage-centred" key="printing">
        <p className="phone-eyebrow">Order status</p>
        <h3>Printing at Campus Print Shop</h3>
        <div className="phone-ring-wrap">
          <svg className="phone-ring" viewBox="0 0 110 110">
            <circle className="phone-ring-track" cx="55" cy="55" r="46" />
            <circle className="phone-ring-value" cx="55" cy="55" r="46" />
          </svg>
          <strong>68%</strong>
        </div>
        <div className="phone-progress"><span className="phone-progress-fill printing-fill" /></div>
        <div className="phone-status-row">
          <span className="done">Received</span>
          <span className="current">Printing</span>
          <span>Ready</span>
        </div>
        <p className="phone-note">We will update you here. No need to stand in queue.</p>
      </div>
    );
  }
  return (
    <div className="phone-stage phone-stage-centred" key="ready">
      <span className="phone-check">
        <svg viewBox="0 0 80 80" fill="none">
          <circle cx="40" cy="40" r="34" />
          <path d="M25 41.5 35.5 52 56 29" />
        </svg>
      </span>
      <p className="phone-eyebrow ready-eyebrow">Order complete</p>
      <h3>Ready to collect</h3>
      <p className="phone-ready-copy">Show this pickup OTP at Campus Print Shop.</p>
      <div className="phone-otp" aria-hidden="true">
        {['4', '8', '2', '1'].map((digit, i) => (
          <span key={digit + i} style={{ animationDelay: `${260 + i * 120}ms` }}>{digit}</span>
        ))}
      </div>
      <span className="phone-action secondary">Track order</span>
    </div>
  );
}

function PhoneMockup() {
  const [reducedMotion] = useState(() => (
    typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ));
  const [stage, setStage] = useState(() => (reducedMotion ? 4 : 0));

  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = setInterval(() => setStage((s) => (s + 1) % PHONE_STAGES.length), 2000);
    return () => clearInterval(timer);
  }, [reducedMotion]);

  return (
    <div className="hero-visual hero-anim" style={{ animationDelay: '300ms' }}>
      <span className="hero-arch" aria-hidden="true" />
      <span className="hero-sun" aria-hidden="true" />
      <figure className="hero-side-photo">
        <img
          src={HERO_PHOTO}
          srcSet={`${HERO_PHOTO} 640w, https://images.pexels.com/photos/7014408/pexels-photo-7014408.jpeg?auto=compress&cs=tinysrgb&w=960 960w`}
          sizes="(max-width: 719px) 140px, 200px"
          alt="Student collecting freshly printed pages from a printer"
          fetchPriority="high"
        />
      </figure>
      <div
        className="phone-mockup"
        role="img"
        aria-label="Animated preview of InstPrint: upload a PDF, smart scan finds colour pages, exact price is shown, the shop prints it, and a pickup OTP is ready."
      >
        <span className="phone-side-button volume" aria-hidden="true" />
        <span className="phone-side-button power" aria-hidden="true" />
        <div className="phone-screen" aria-hidden="true">
          <div className="phone-header">
            <span className="phone-brand">
              <span className="phone-brand-mark">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V3h12v6" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v7H6z" /></svg>
              </span>
              InstPrint
            </span>
            <span className="phone-island" />
            <span className="phone-bell">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21a2.2 2.2 0 0 0 4 0" /></svg>
            </span>
          </div>
          <div className="phone-segments">
            {PHONE_STAGES.map((label, i) => (
              <span key={label} className="phone-segment">
                <span
                  key={i === stage ? `active-${stage}` : `done-${i}`}
                  className={i < stage ? 'filled' : i === stage ? 'filling' : ''}
                />
              </span>
            ))}
          </div>
          <div className="phone-body">
            <PhoneStage stage={stage} />
          </div>
          <div className="phone-bottom-nav">
            <span className={stage === 0 ? 'active' : ''}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>
              Home
            </span>
            <span className={stage > 0 && stage < 3 ? 'active' : ''}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V3h12v6" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v7H6z" /></svg>
              Order
            </span>
            <span className={stage >= 3 ? 'active' : ''}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.6" /></svg>
              Track
            </span>
            <span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10v10h16V10" /><path d="m3 6 1.5-3h15L21 6c0 1.7-1.3 3-3 3-1.2 0-2.2-.7-2.7-1.7C14.8 8.3 13.5 9 12 9s-2.8-.7-3.3-1.7C8.2 8.3 7.2 9 6 9 4.3 9 3 7.7 3 6z" /><path d="M9 20v-6h6v6" /></svg>
              Shops
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home({ setView }) {
  const rootRef = useReveal();
  const servicesRef = useRef(null);
  const [serviceIdx, setServiceIdx] = useState(0);

  const onServicesScroll = () => {
    const el = servicesRef.current;
    if (!el || !el.firstElementChild) return;
    const cardW = el.firstElementChild.getBoundingClientRect().width + 14;
    setServiceIdx(Math.min(services.length - 1, Math.round(el.scrollLeft / cardW)));
  };

  return (
    <main ref={rootRef} className="home">
      {/* Colour-block hero */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <h1 className="hero-anim" style={{ animationDelay: '0ms' }}>
              Print your assignment.<br />Skip the queue.
            </h1>
            <p className="hero-sub hero-anim" style={{ animationDelay: '110ms' }}>
              Upload from your phone, see the exact price, collect from your
              campus shop with an OTP.
            </p>
            <div className="hero-pills hero-anim" style={{ animationDelay: '220ms' }}>
              <span>B/W <strong>₹2</strong>/page</span>
              <span>Colour <strong>₹10</strong>/page</span>
              <span>Binding <strong>₹40</strong></span>
            </div>
          </div>
          <PhoneMockup />
        </div>
      </section>

      {/* Overlapping upload CTA card */}
      <div className="hero-cta-wrap">
        <div className="hero-cta-card hero-anim" style={{ animationDelay: '330ms' }}>
          <div className="hero-cta-text">
            <strong>Have a PDF ready?</strong>
            <span>We count pages and colour pages for you.</span>
          </div>
          <button className="btn primary big" onClick={() => setView('order')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V4m0 0 4 4m-4-4L8 8" /><path d="M4 20h16" />
            </svg>
            Upload &amp; print
          </button>
        </div>
      </div>

      {/* Swipeable services */}
      <section className="section services-section">
        <div className="section-head reveal">
          <h2>What do you want to print?</h2>
          <button className="text-link" onClick={() => setView('shops')}>All shops &amp; rates</button>
        </div>
        <div className="services-row" ref={servicesRef} onScroll={onServicesScroll}>
          {services.map((s, i) => (
            <button
              key={s.title} className="service-card reveal" style={{ transitionDelay: `${i * 70}ms` }}
              onClick={() => setView(s.view)}
            >
              <img
                src={`https://images.unsplash.com/${s.img}?w=640&q=80&auto=format&fit=crop`}
                srcSet={`https://images.unsplash.com/${s.img}?w=480&q=80&auto=format&fit=crop 480w, https://images.unsplash.com/${s.img}?w=800&q=80&auto=format&fit=crop 800w`}
                sizes="(max-width: 719px) 68vw, 260px"
                alt={s.alt} loading="lazy"
              />
              <span className="service-body">
                <strong>{s.title}</strong>
                <span className="service-note">{s.note}</span>
                <span className="service-price">{s.price}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="services-dots" aria-hidden="true">
          {services.map((s, i) => (
            <span key={s.title} className={i === serviceIdx ? 'dot active' : 'dot'} />
          ))}
        </div>
      </section>

      {/* Interactive calculator */}
      <section className="section band-cream">
        <div className="section-head reveal">
          <h2>Check your price in seconds</h2>
        </div>
        <p className="section-sub reveal">
          A 40-page report with only 3 colour pages should not cost colour rate
          for all 40. Try it:
        </p>
        <PriceCalculator setView={setView} />
      </section>

      {/* How it works + printer animation */}
      <section className="section">
        <div className="section-head reveal"><h2>How it works</h2></div>
        <div className="how-wrap">
          <div className="steps-wrap reveal">
            {steps.map(([title, text], i) => (
              <article
                className={`step-card reveal ${i % 2 ? 'from-right' : 'from-left'}`}
                key={title} style={{ transitionDelay: `${i * 120}ms` }}
              >
                <span className="step-num">{i + 1}</span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </article>
            ))}
          </div>
          <div className="reveal"><PrinterAnimation /></div>
        </div>
      </section>

      {/* Shop owners */}
      <section className="section band-solid">
        <div className="split">
          <div className="reveal">
            <h2>Run a print shop near campus?</h2>
            <p className="lead">
              Add your shop with your own rates and timings. Orders arrive with the
              file, page count and total already calculated. Mark Printing, then
              Ready, and hand over against the customer OTP.
            </p>
            <div className="hero-actions">
              <button className="btn on-dark big" onClick={() => setView('shops')}>Add your shop</button>
              <button className="btn outline-dark big" onClick={() => setView('desk')}>Open Shop Desk</button>
            </div>
          </div>
          <figure className="photo reveal">
            <img
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=960&q=80&auto=format&fit=crop"
              srcSet="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=640&q=80&auto=format&fit=crop 640w, https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=960&q=80&auto=format&fit=crop 960w"
              sizes="(max-width: 719px) 100vw, 520px"
              alt="Students on campus working together with a laptop and printed notes"
              loading="lazy"
            />
          </figure>
        </div>
      </section>

      {/* FAQ */}
      <section className="section narrow">
        <div className="section-head reveal"><h2>Common questions</h2></div>
        <div className="faq-list">
          {faqs.map(([q, a], i) => (
            <details className="reveal" key={q} style={{ transitionDelay: `${i * 60}ms` }}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
