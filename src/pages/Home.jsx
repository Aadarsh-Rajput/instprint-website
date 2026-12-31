import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { calculatePrice, formatRupees } from '../utils/pricing.js';


const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const RATES = { bw: 2, colour: 10, binding: 40, lamination: 30, staple: 5 };

const services = [
  { title: 'Assignment print', note: 'Black & white, A4', price: '₹2 / page', view: 'order', visual: 'assignment' },
  { title: 'Colour prints', note: 'Charts, diagrams, photos', price: '₹10 / page', view: 'order', visual: 'colour' },
  { title: 'Spiral binding', note: 'Project reports & records', price: '₹40', view: 'order', visual: 'spiral' },
  { title: 'Lamination', note: 'Certificates & ID copies', price: '₹30', view: 'order', visual: 'lamination' },
  { title: 'Group printing', note: 'One code, clear bill split', price: 'From ₹2 / page', view: 'groups', visual: 'group' },
];


// Service card visuals: hand-drawn SVG scenes in brand colours instead of
// stock photos — sharper, on-brand, and zero image downloads. Motion is
// CSS transform/opacity only and pauses offscreen (anim-paused on the row).
function ServiceVisual({ kind }) {
  const dots = Array.from({ length: 24 }, (_, i) => (
    <circle key={i} cx={18 + (i % 8) * 42} cy={20 + Math.floor(i / 8) * 78} r="2.2" className="sv-dot" />
  ));
  return (
    <span className={`service-visual sv-${kind}`} aria-hidden="true">
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
        <rect width="320" height="200" className="sv-bg" />
        {dots}
        {kind === 'assignment' && (
          <g className="sv-float">
            <rect x="104" y="34" width="118" height="142" rx="8" className="sv-paper sv-paper-back" transform="rotate(-7 163 105)" />
            <rect x="104" y="30" width="118" height="142" rx="8" className="sv-paper" transform="rotate(3 163 101)" />
            <g className="sv-lines" transform="rotate(3 163 101)">
              <rect x="122" y="54" width="62" height="9" rx="4.5" className="sv-line-strong" />
              <rect x="122" y="78" width="82" height="6" rx="3" />
              <rect x="122" y="94" width="82" height="6" rx="3" />
              <rect x="122" y="110" width="58" height="6" rx="3" />
              <rect x="122" y="132" width="82" height="6" rx="3" />
              <rect x="122" y="148" width="44" height="6" rx="3" />
            </g>
            <g className="sv-check">
              <circle cx="226" cy="152" r="21" />
              <path d="m216 152 7 7 14-15" />
            </g>
          </g>
        )}
        {kind === 'colour' && (
          <g>
            <g className="sv-thumb sv-thumb-l"><rect x="52" y="48" width="92" height="118" rx="8" className="sv-paper" /><circle cx="82" cy="82" r="13" className="sv-c-rust" /><path d="M62 148 96 108l22 24 16-16v32H62z" className="sv-c-slate" /></g>
            <g className="sv-thumb sv-thumb-r"><rect x="178" y="48" width="92" height="118" rx="8" className="sv-paper" /><rect x="194" y="118" width="14" height="32" rx="3" className="sv-bar sv-c-gold" /><rect x="216" y="98" width="14" height="52" rx="3" className="sv-bar sv-c-rust" style={{ animationDelay: '0.25s' }} /><rect x="238" y="76" width="14" height="74" rx="3" className="sv-bar sv-c-slate" style={{ animationDelay: '0.5s' }} /></g>
            <circle cx="160" cy="42" r="10" className="sv-c-gold sv-pulse" />
            <circle cx="188" cy="34" r="6" className="sv-c-rust sv-pulse" style={{ animationDelay: '0.4s' }} />
            <circle cx="136" cy="32" r="5" className="sv-c-slate sv-pulse" style={{ animationDelay: '0.8s' }} />
          </g>
        )}
        {kind === 'spiral' && (
          <g className="sv-float">
            <rect x="104" y="26" width="128" height="150" rx="10" className="sv-cover" />
            <rect x="104" y="26" width="128" height="150" rx="10" className="sv-cover-edge" />
            <rect x="140" y="56" width="66" height="10" rx="5" className="sv-line-gold" />
            <rect x="140" y="80" width="48" height="6" rx="3" className="sv-line-soft" />
            <rect x="140" y="94" width="56" height="6" rx="3" className="sv-line-soft" />
            <circle cx="196" cy="140" r="15" className="sv-seal" />
            <path d="m189 140 5 5 9-10" className="sv-seal-check" />
            {Array.from({ length: 7 }, (_, i) => (
              <circle key={i} cx="104" cy={44 + i * 19} r="8" className="sv-ring" style={{ animationDelay: `${i * 0.18}s` }} />
            ))}
          </g>
        )}
        {kind === 'lamination' && (
          <g>
            <rect x="66" y="38" width="188" height="126" rx="10" className="sv-paper" />
            <rect x="66" y="38" width="188" height="126" rx="10" className="sv-laminate-edge" />
            <rect x="126" y="60" width="68" height="9" rx="4.5" className="sv-line-strong" />
            <rect x="96" y="84" width="128" height="6" rx="3" className="sv-line" />
            <rect x="112" y="99" width="96" height="6" rx="3" className="sv-line" />
            <circle cx="160" cy="134" r="16" className="sv-seal" />
            <path d="m152 134 6 6 11-12" className="sv-seal-check" />
            <path d="M160 150l-7 18 7-5 7 5z" className="sv-ribbon" />
            <rect x="-40" y="20" width="46" height="170" className="sv-shine" transform="rotate(18 0 100)" />
          </g>
        )}
        {kind === 'group' && (
          <g>
            {[
              [92, 'sv-c-slate', '0s'], [160, 'sv-c-gold', '0.35s'], [228, 'sv-c-rust', '0.7s'],
            ].map(([cx, cls, delay]) => (
              <g key={cx} className="sv-avatar" style={{ animationDelay: delay }}>
                <circle cx={cx} cy="74" r="27" className={`sv-avatar-bg ${cls}`} />
                <circle cx={cx} cy="66" r="10" className="sv-avatar-head" />
                <path d={`M${cx - 15} 94c3-11 9-16 15-16s12 5 15 16z`} className="sv-avatar-head" />
              </g>
            ))}
            <path d="M92 112v14m68-14v14m68-14v14M92 126h136" className="sv-split-line" />
            {[92, 160, 228].map((cx) => (
              <g key={cx}><rect x={cx - 30} y="140" width="60" height="26" rx="13" className="sv-bill-pill" /><rect x={cx - 16} y="150" width="32" height="6" rx="3" className="sv-line-gold" /></g>
            ))}
          </g>
        )}
      </svg>
    </span>
  );
}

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

// Real product benefits only — no invented counts or testimonials.
const features = [
  {
    title: 'Colour pages, counted', kind: 'scan',
    text: 'Colour pages are detected page by page, so B/W pages never cost the colour rate.',
    icon: <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3M8.5 11h5M11 8.5v5" /></>,
  },
  {
    title: 'Exact price first', kind: 'price',
    text: 'See the full total before you order. Pay at the shop, nothing extra at the counter.',
    icon: <><path d="M12 3v18M7 7.5c0-1.4 2.2-2.5 5-2.5s5 1.1 5 2.5-2 2.3-5 2.8-5 1.4-5 2.9 2.2 2.8 5 2.8 5-1.2 5-2.6" /></>,
  },
  {
    title: 'OTP pickup', kind: 'otp',
    text: 'Track your order here, walk in when it is Ready, collect with your pickup OTP.',
    icon: <><circle cx="8" cy="15.5" r="4.5" /><path d="m11.2 12.3 8.3-8.3M17 6.5l2.5 2.5M14 9.5l2 2" /></>,
  },
  {
    title: 'Group bill split', kind: 'group',
    text: 'Print together with one group code. Everyone sees their own share before ordering.',
    icon: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 15.4c1.6.7 2.7 2.2 3.1 4.6" /></>,
  },
  {
    title: 'Shop Desk queue', kind: 'desk',
    text: 'Owners see every order in one queue and move it from Placed to Ready.',
    icon: <><path d="M4 10V4h16v6M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v7H6zM9 17.5h6" /></>,
  },
];


// Bento mini-visuals: product moments, not decoration. CSS/SVG only,
// looping bits pause offscreen via anim-paused on the grid.
function BentoVisual({ kind }) {
  if (kind === 'scan') return (
    <span className="bento-visual bento-scan" aria-hidden="true">
      <span className="bento-thumbs">
        {[0,1,2,3].map((i) => (
          <span key={i} className={i === 1 ? 'bento-thumb colour' : 'bento-thumb'}>
            <i /><i />{i === 1 ? <b /> : <i />}
          </span>
        ))}
        <span className="bento-beam" />
      </span>
      {/* Desktop only (hidden on mobile, where the card is already
          compact): fills the tall 2-row card with an honest example. */}
      <span className="bento-example">
        <span className="bento-example-head">
          <em>Example scan</em><strong>Saves ₹296</strong>
        </span>
        <span className="bento-example-rows">
          <span><b>40</b>pages scanned</span>
          <span className="is-colour"><b>3</b>colour pages</span>
          <span><b>37</b>B/W pages</span>
        </span>
        <span className="bento-example-note">
          Colour rate applies to 3 pages only — not all 40.
        </span>
      </span>
      <span className="bento-chip">Colour page found</span>
    </span>
  );
  if (kind === 'price') return (
    <span className="bento-visual bento-rates" aria-hidden="true">
      <span><em>Black &amp; white</em><strong>₹2</strong></span>
      <span><em>Colour</em><strong>₹10</strong></span>
      <span><em>Spiral binding</em><strong>₹40</strong></span>
    </span>
  );
  if (kind === 'otp') return (
    <span className="bento-visual bento-otp" aria-hidden="true">
      <span className="bento-ready">Ready</span>
      <span className="bento-otp-boxes">{['4','8','2','1'].map((d,i)=><b key={i} style={{animationDelay:`${i*0.35}s`}}>{d}</b>)}</span>
    </span>
  );
  if (kind === 'desk') return (
    <span className="bento-visual bento-queue" aria-hidden="true">
      <span><i />Placed</span>
      <span className="active"><i />Printing</span>
      <span><i />Ready</span>
    </span>
  );
  return (
    <span className="bento-visual bento-group" aria-hidden="true">
      <span className="bento-avatars"><i>A</i><i>B</i><i>C</i></span>
      <span className="bento-shares"><i /><i /><i /></span>
    </span>
  );
}

const checklist = ['PDF or photo ready', 'Colour pages checked', 'Campus shop chosen', 'OTP ready at pickup'];

// Scroll reveals with one IntersectionObserver + CSS transitions.
// Native scrolling only: nothing runs per scroll frame, so scrolling in
// either direction never repaints animation work. Content is visible by
// default — the hidden "will-reveal" state is added by this effect
// (before paint, via useLayoutEffect) only when IO is available and the
// user has not asked for reduced motion, so if JS/IO fails nothing ever
// stays invisible.
function useHomeMotion() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return undefined;
    if (!('IntersectionObserver' in window)) return undefined;

    const targets = [...root.querySelectorAll('.reveal, .steps-wrap')];
    const timers = [];
    const cleanupEl = (el) => {
      el.classList.remove('will-reveal', 'in');
      el.style.removeProperty('--reveal-delay');
    };
    targets.forEach((el) => {
      // Stagger by position among reveal siblings (service/feature/step/
      // FAQ groups), capped so later items never wait long.
      const siblings = el.parentElement
        ? [...el.parentElement.children].filter((c) => c.classList?.contains('reveal'))
        : [];
      const index = Math.max(0, siblings.indexOf(el));
      el.style.setProperty('--reveal-delay', `${Math.min(index, 5) * 45}ms`);
      el.classList.add('will-reveal');
    });

    let io;
    try {
      io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          // Reveal when it enters, or immediately if it is already above
          // the viewport (page refreshed mid-scroll) so scrolling back
          // up never meets faded-out sections.
          if (!entry.isIntersecting && entry.boundingClientRect.bottom >= 0) return;
          io.unobserve(el);
          if (entry.boundingClientRect.bottom < 0) { cleanupEl(el); return; }
          el.classList.add('in');
          // Drop the reveal classes once the transition is done so hover/
          // press transforms are never delayed or overridden afterwards.
          timers.push(setTimeout(() => cleanupEl(el), el.classList.contains('steps-wrap') ? 1300 : 900));
        });
      }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
    } catch {
      targets.forEach(cleanupEl);
      return undefined;
    }
    targets.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
      targets.forEach(cleanupEl);
    };
  }, []);
  return ref;
}

// Tweens the displayed amount so price changes feel alive. The pop is a
// CSS animation restarted by keying the span on the target value.
function AnimatedAmount({ value }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current; const to = value; prev.current = value;
    if (from === to) { setShown(to); return undefined; }
    if (prefersReducedMotion()) { setShown(to); return undefined; }
    let raf; const start = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - start) / 420);
      setShown(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span key={value} className="animated-amount">{formatRupees(shown)}</span>;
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
  // Real comparison: same job priced as if every page were colour.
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
        {savings > 0 && (
          <p className="calc-savings">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11" /></svg>
            <span>
              Colour scan saves you <strong>{formatRupees(savings)}</strong> vs printing
              all {pages} pages in colour ({formatRupees(allColourTotal)}).
            </span>
          </p>
        )}
        <button className="btn primary big block" onClick={() => setView('order')}>Order at this price</button>
        <p className="hint calc-hint">Usual campus rates. Your shop total is confirmed before ordering.</p>
      </div>
    </div>
  );
}

// True only while the element is on screen and the tab is visible, so
// looping animations never burn frames during scroll elsewhere / in
// background tabs.
function useOnScreen() {
  const ref = useRef(null);
  const [active, setActive] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    let onScreen = true;
    const update = () => setActive(onScreen && !document.hidden);
    const io = new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
      update();
    }, { rootMargin: '0px' });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);
  return [ref, active];
}

// Animated printer illustration: paper slides out, status cycles.
// Generic process illustration only — no order data.
function PrinterAnimation() {
  const [stage, setStage] = useState(0);
  const [wrapRef, active] = useOnScreen();
  useEffect(() => {
    if (!active) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setStage((s) => (s + 1) % 3), 1600);
    return () => clearInterval(timer);
  }, [active]);
  const labels = ['Uploaded', 'Printing', 'Ready to collect'];
  return (
    <div ref={wrapRef} className={active ? 'printer-anim' : 'printer-anim anim-paused'} aria-hidden="true">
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

// Hero photo: a real student collecting printed pages. One straight
// photograph, no mockup/arch/decoration — the product reads as real.
const HERO_PHOTO_BASE = 'https://images.pexels.com/photos/7014408/pexels-photo-7014408.jpeg?auto=compress&cs=tinysrgb';

function HeroPhoto() {
  return (
    <figure className="hero-photo hero-anim" style={{ animationDelay: '140ms' }}>
      <img
        src={`${HERO_PHOTO_BASE}&w=960`}
        srcSet={`${HERO_PHOTO_BASE}&w=640 640w, ${HERO_PHOTO_BASE}&w=960 960w, ${HERO_PHOTO_BASE}&w=1280 1280w`}
        sizes="(max-width: 719px) calc(100vw - 2rem), 520px"
        alt="Student collecting freshly printed pages from a printer"
        width="960" height="720" fetchPriority="high" decoding="async"
      />
      <figcaption className="hero-order-card">
        <span className="hero-order-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m4.5 12.5 5 5 10-11" /></svg>
        </span>
        <span className="hero-order-meta">
          <strong>Ready to collect</strong>
          <span>Campus Print Shop · Example order</span>
        </span>
        <span className="hero-order-otp" aria-label="Example pickup OTP 4821">
          <small>OTP</small><strong>4 8 2 1</strong>
        </span>
      </figcaption>
    </figure>
  );
}

export default function Home({ setView }) {
  const rootRef = useHomeMotion();
  const servicesRef = useRef(null);
  const [servicesWrapRef, servicesActive] = useOnScreen();
  const [serviceIdx, setServiceIdx] = useState(0);
  const [bentoRef, bentoActive] = useOnScreen();

  const scrollTicking = useRef(false);
  const onServicesScroll = () => {
    if (scrollTicking.current) return;
    scrollTicking.current = true;
    requestAnimationFrame(() => {
      scrollTicking.current = false;
      const el = servicesRef.current;
      if (!el || !el.firstElementChild) return;
      const cardW = el.firstElementChild.getBoundingClientRect().width + 14;
      const next = Math.min(services.length - 1, Math.round(el.scrollLeft / cardW));
      setServiceIdx((prev) => (prev === next ? prev : next));
    });
  };

  return (
    <main ref={rootRef} className="home">
      {/* Real product hero: light graph-paper, real photo, one order card */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <h1>
              <span className="hero-line hero-anim">Print your assignment.</span>
              <span className="hero-line hero-anim" style={{ animationDelay: '60ms' }}>Skip the queue.</span>
            </h1>
            <p className="hero-sub hero-anim" style={{ animationDelay: '120ms' }}>
              Upload from your phone, see the exact price, and collect from
              your campus shop with an OTP.
            </p>
            <div className="hero-cta-actions hero-anim" style={{ animationDelay: '180ms' }}>
              <button className="btn primary big" onClick={() => setView('order')}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 16V4m0 0 4 4m-4-4L8 8" /><path d="M4 20h16" />
                </svg>
                Upload &amp; print
              </button>
              <button className="btn big hero-secondary" onClick={() => setView('shops')}>
                View shops &amp; rates
              </button>
            </div>
            <p className="hero-rates hero-anim" style={{ animationDelay: '240ms' }}>
              <span>B/W <strong>₹2</strong>/page</span>
              <span aria-hidden="true">·</span>
              <span>Colour <strong>₹10</strong>/page</span>
              <span aria-hidden="true">·</span>
              <span>Binding <strong>₹40</strong></span>
            </p>
          </div>
          <HeroPhoto />
        </div>
      </section>

      {/* Swipeable services */}
      <section className="section services-section">
        <div className="section-head reveal">
          <h2>What do you want to print?</h2>
          <button className="text-link" onClick={() => setView('shops')}>All shops &amp; rates</button>
        </div>
        <div className={servicesActive ? 'services-row' : 'services-row anim-paused'} ref={(el) => { servicesRef.current = el; servicesWrapRef.current = el; }} onScroll={onServicesScroll}>
          {services.map((s, i) => (
            <button
              key={s.title} className="service-card reveal"
              onClick={() => setView(s.view)}
            >
              <ServiceVisual kind={s.visual} />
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

      {/* Why students use InstPrint */}
      <section className="section features-section">
        <div className="section-head reveal">
          <h2>Built for campus printing</h2>
        </div>
        <div ref={bentoRef} className={bentoActive ? 'feature-grid bento-grid' : 'feature-grid bento-grid anim-paused'}>
          {features.map((f) => (
            <article className={`feature-item bento-${f.kind} reveal`} key={f.title}>
              <span className="feature-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{f.icon}</svg>
              </span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              <BentoVisual kind={f.kind} />
            </article>
          ))}
        </div>
      </section>

      {/* Interactive calculator */}
      <section className="section band-cream calc-section">
        <span className="bg-watermark" aria-hidden="true">PRINT</span>
        <div className="section-head reveal">
          <h2>See your exact price</h2>
        </div>
        <p className="section-sub reveal">
          A 40-page report with only 3 colour pages should not cost colour rate
          for all 40. Try it:
        </p>
        <PriceCalculator setView={setView} />
      </section>

      {/* How it works + printer animation */}
      <section className="section how-section">
        <div className="section-head reveal"><h2>How it works</h2></div>
        <div className="how-wrap">
          <div className="steps-wrap">
            {steps.map(([title, text], i) => (
              <article
                className={`step-card reveal ${i % 2 ? 'from-right' : 'from-left'}`}
                key={title}
              >
                <span className="step-num">{i + 1}</span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </article>
            ))}
          </div>
          <div className="reveal"><PrinterAnimation /></div>
        </div>
        <ul className="checklist reveal" aria-label="Print checklist">
          {checklist.map((item) => (
            <li key={item}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11" /></svg>
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* Shop owners */}
      <section className="section band-solid shop-section">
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
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=640&q=75&auto=format&fit=crop"
              srcSet="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=560&q=75&auto=format&fit=crop 560w, https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=75&auto=format&fit=crop 800w"
              sizes="(max-width: 719px) 100vw, 520px"
              alt="Students on campus working together with a laptop and printed notes"
              width="800" height="600" loading="lazy" decoding="async"
            />
          </figure>
        </div>
      </section>

      {/* FAQ */}
      <section className="section narrow faq-section">
        <div className="section-head reveal"><h2>Common questions</h2></div>
        <div className="faq-list">
          {faqs.map(([q, a], i) => (
            <details className="reveal" key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
