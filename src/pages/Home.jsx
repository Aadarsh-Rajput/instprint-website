import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { formatRupees } from '../utils/pricing.js';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const RATES = { bw: 2, colour: 10, binding: 40, lamination: 30, staple: 0 }; // stapling is free
// Calculator-only usual rates: duplex B/W is cheaper per side, A3 doubles
// print rates, finishing is charged per copy. Order pricing is untouched.
const fmtMoney = (n) => (Number.isInteger(n)
  ? formatRupees(n)
  : `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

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
      setShown(Math.round((from + (to - from) * (1 - Math.pow(1 - k, 3))) * 2) / 2);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(popTimer); };
  }, [value]);
  return <span className={pop ? 'amount-pop' : undefined}>{fmtMoney(shown)}</span>;
}

function Stepper({ label, value, onChange, min = 0, max = 500 }) {
  const clamp = (n) => Math.min(max, Math.max(min, n));
  return (
    <div className="stepper-row">
      <span className="stepper-label">{label}</span>
      <div className="stepper">
        <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min}
          onClick={() => onChange(clamp(value - 1))}>−</button>
        <span className="stepper-value" key={value} aria-live="polite">{value}</span>
        <button type="button" aria-label={`Increase ${label}`} disabled={value >= max}
          onClick={() => onChange(clamp(value + 1))}>+</button>
      </div>
    </div>
  );
}

const FINISHES = [
  ['none', 'None', 0],
  ['staple', 'Staple — Free', RATES.staple],
  ['spiral', 'Spiral', RATES.binding],
  ['lamination', 'Lamination', RATES.lamination],
];
const PRESETS = [
  ['Assignment', { pages: 12, colour: 0, sides: 'single', finish: 'staple' }],
  ['Report', { pages: 40, colour: 3, sides: 'duplex', finish: 'spiral' }],
];

// Stationery variants: Indian campus brands/types. Cart keys are
// "itemId:variantId" so multiple variants of one item stay distinct lines.
const STATIONERY = [
  { id: 'pen', name: 'Pen',
    icon: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>,
    variants: [
      { id: 'cello-butterflow-blue', label: 'Cello Butterflow', sub: 'Ball pen · Blue', price: 10 },
      { id: 'reynolds-045-blue', label: 'Reynolds 045', sub: 'Ball pen · Blue', price: 10 },
      { id: 'flair-writometer-blue', label: 'Flair Writo-meter', sub: 'Ball pen · Blue', price: 15 },
      { id: 'cello-gel-blue', label: 'Cello Gel', sub: 'Gel pen · Blue', price: 20 },
      { id: 'classmate-gel-black', label: 'Classmate Gel', sub: 'Gel pen · Black', price: 20 },
    ] },
  { id: 'pencil', name: 'Pencil',
    icon: <><path d="m14.5 5.5 4 4L8 20H4v-4Z" /><path d="m12.5 7.5 4 4" /></>,
    variants: [
      { id: 'nataraj', label: 'Nataraj', sub: 'HB pencil', price: 5 },
      { id: 'apsara', label: 'Apsara', sub: 'HB pencil', price: 6 },
      { id: 'classmate', label: 'Classmate', sub: 'HB pencil', price: 8 },
      { id: 'faber-castell', label: 'Faber-Castell', sub: 'HB pencil', price: 10 },
    ] },
  { id: 'notebook', name: 'Notebook',
    icon: <><path d="M6 3h13v18H6z" /><path d="M6 7H4M6 12H4M6 17H4M10 8h5" /></>,
    variants: [
      { id: 'classmate-40', label: 'Classmate · 40 pages', sub: 'Single line', price: 30 },
      { id: 'classmate-60', label: 'Classmate · 60 pages', sub: 'Single line', price: 45 },
      { id: 'classmate-100', label: 'Classmate · 100 pages', sub: 'Single line', price: 60 },
      { id: 'camlin-100', label: 'Camlin · 100 pages', sub: 'Single line', price: 55 },
      { id: 'classmate-200', label: 'Classmate · 200 pages', sub: 'Single line', price: 110 },
    ] },
  { id: 'file', name: 'File',
    icon: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /></>,
    variants: [
      { id: 'transparent-button', label: 'Transparent button file', sub: 'No punching needed', price: 25 },
      { id: 'paper', label: 'Paper file', sub: 'No punching needed', price: 20 },
      { id: 'ring', label: 'Ring file', sub: 'Needs punching — free', price: 80, punch: true },
      { id: 'lever-arch', label: 'Lever arch file', sub: 'Needs punching — free', price: 130, punch: true },
    ] },
  { id: 'scale', name: 'Scale',
    icon: <><rect x="2.5" y="9" width="19" height="6" rx="1" /><path d="M7 9v3M11 9v3M15 9v3M19 9v3" /></>,
    variants: [
      { id: 'camlin-30', label: 'Camlin 30 cm', sub: 'Plastic scale', price: 20 },
      { id: 'classmate-30', label: 'Classmate 30 cm', sub: 'Plastic scale', price: 25 },
      { id: 'steel-30', label: 'Steel scale 30 cm', sub: 'Metal scale', price: 60 },
    ] },
  { id: 'highlighter', name: 'Highlighter',
    icon: <><path d="m9 11 6-7 4 4-6 7H9Z" /><path d="M9 11l-4 4v4h4l4-4M5 21h14" /></>,
    variants: [
      { id: 'camlin-yellow', label: 'Camlin · Yellow', price: 25, dot: '#facc15' },
      { id: 'camlin-pink', label: 'Camlin · Pink', price: 25, dot: '#f472b6' },
      { id: 'camlin-green', label: 'Camlin · Green', price: 25, dot: '#4ade80' },
      { id: 'camlin-blue', label: 'Camlin · Blue', price: 25, dot: '#38bdf8' },
      { id: 'faber-yellow', label: 'Faber-Castell · Yellow', price: 35, dot: '#facc15' },
    ] },
  { id: 'sticky', name: 'Sticky notes',
    icon: <><path d="M5 3h14v11l-5 5H5z" /><path d="M19 14h-5v5" /></>,
    variants: [
      { id: 'small-yellow', label: 'Small 3×3 · Yellow', sub: '100 sheets', price: 30, dot: '#fde047' },
      { id: 'small-pink', label: 'Small 3×3 · Pink', sub: '100 sheets', price: 30, dot: '#f9a8d4' },
      { id: 'big-yellow', label: 'Big 3×5 · Yellow', sub: '100 sheets', price: 50, dot: '#fde047' },
      { id: 'big-pink', label: 'Big 3×5 · Pink', sub: '100 sheets', price: 50, dot: '#f9a8d4' },
    ] },
  { id: 'eraser', name: 'Eraser',
    icon: <><path d="m7 21-4.3-4.3a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4L13 21" /><path d="M22 21H7" /><path d="m5 11 9 9" /></>,
    variants: [
      { id: 'nataraj', label: 'Nataraj', sub: 'Dust-free eraser', price: 5 },
      { id: 'apsara', label: 'Apsara', sub: 'Dust-free eraser', price: 6 },
    ] },
  { id: 'calculator', name: 'Calculator',
    icon: <><rect x="5" y="2.5" width="14" height="19" rx="2" /><path d="M8.5 6.5h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01" /></>,
    note: 'Casio prices are approximate online prices in India — shop price confirmed before ordering.',
    variants: [
      { id: 'casio-hl-815l', label: 'Casio HL-815L', sub: 'Basic · 8-digit display', price: 175 },
      { id: 'casio-mj-120d', label: 'Casio MJ-120D', sub: 'Desktop · 12-digit, check & correct', price: 545 },
      { id: 'casio-fx-82ms-2', label: 'Casio fx-82MS-2', sub: 'Scientific · 240 functions', price: 589 },
      { id: 'casio-fx-82es-plus-2', label: 'Casio fx-82ES PLUS-2', sub: 'Scientific · Natural display, 252 functions', price: 745 },
      { id: 'casio-fx-991ms-2', label: 'Casio fx-991MS-2', sub: 'Scientific · 401 functions', price: 1237 },
      { id: 'casio-fx-991es-plus-2', label: 'Casio fx-991ES PLUS-2', sub: 'Scientific · Natural display, 417 functions', price: 1475 },
      { id: 'casio-fx-991cw', label: 'Casio fx-991CW ClassWiz', sub: 'Scientific · High-resolution display', price: 1495 },
    ] },
];

function Segmented({ label, hint, value, options, onChange }) {
  return (
    <div className="calc-field">
      <span className="stepper-label">{label}{hint && <small> {hint}</small>}</span>
      <div className="seg" role="group" aria-label={label}>
        {options.map(([val, text, disabled]) => (
          <button key={val} type="button" aria-pressed={value === val} disabled={disabled}
            className={value === val ? 'seg-btn selected' : 'seg-btn'}
            onClick={() => onChange(val)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

function PriceCalculator({ setView }) {
  const [pages, setPages] = useState(40);
  const [colour, setColour] = useState(3);
  const [copies, setCopies] = useState(1);
  const [sides, setSides] = useState('single');
  const [size, setSize] = useState('A4');
  const [finish, setFinish] = useState('spiral');
  const [punching, setPunching] = useState(false);
  const [cart, setCart] = useState({}); // { 'itemId:variantId': qty }
  // Stationery picker modal: item being chosen, its variant + qty draft.
  const [modalItem, setModalItem] = useState(null);
  const [modalVariant, setModalVariant] = useState(null);
  const [modalQty, setModalQty] = useState(1);
  const modalCloseRef = useRef(null);
  const lastTriggerRef = useRef(null);
  // Finish auto-switched by a ring/lever file, restored when the last
  // punch-needing file leaves the cart (unless the user changed it since).
  const punchAutoFinish = useRef(null);
  const duplex = sides === 'duplex';
  const sizeMult = size === 'A3' ? 2 : 1;
  const bwRate = (duplex ? 1.5 : RATES.bw) * sizeMult;
  const colourRate = RATES.colour * sizeMult;
  const finishPrice = FINISHES.find(([v]) => v === finish)[2];
  const finishLabel = FINISHES.find(([v]) => v === finish)[1];
  const bwPages = pages - colour;
  const needsPunch = STATIONERY.some(({ id, variants }) =>
    variants.some((v) => v.punch && (cart[`${id}:${v.id}`] || 0) > 0));
  const punchOn = (punching || needsPunch) && finish !== 'spiral';
  const punchPrice = 0; // hole punching is free
  const perCopy = bwPages * bwRate + colour * colourRate + finishPrice + punchPrice;
  const printTotal = perCopy * copies;
  const cartLines = STATIONERY.flatMap((item) => item.variants
    .filter((v) => (cart[`${item.id}:${v.id}`] || 0) > 0)
    .map((v) => ({ item, variant: v, qty: cart[`${item.id}:${v.id}`] })));
  const stationeryTotal = cartLines.reduce((sum, { variant, qty }) => sum + qty * variant.price, 0);
  const itemQty = (id) => STATIONERY.find((i) => i.id === id).variants
    .reduce((sum, v) => sum + (cart[`${id}:${v.id}`] || 0), 0);
  const total = printTotal + stationeryTotal;
  const allColourTotal = (pages * colourRate + finishPrice + punchPrice) * copies;
  const savings = allColourTotal - printTotal;
  const setQty = (item, variant, qty) => {
    const next = Math.min(10, Math.max(0, qty));
    const nextCart = { ...cart, [`${item.id}:${variant.id}`]: next };
    setCart(nextCart);
    const stillNeedsPunch = STATIONERY.some(({ id, variants }) =>
      variants.some((v) => v.punch && (nextCart[`${id}:${v.id}`] || 0) > 0));
    // Ring / lever arch files need punched pages: free punching turns on
    // via needsPunch (not the manual toggle, so removing the file turns it
    // back off), and spiral binding drops to staple — the file holds the
    // pages instead. Removing the last such file restores the old finish.
    if (variant.punch && next > 0 && finish === 'spiral') {
      punchAutoFinish.current = 'spiral';
      setFinish('staple');
    } else if (!stillNeedsPunch && punchAutoFinish.current) {
      if (finish === 'staple') setFinish(punchAutoFinish.current);
      punchAutoFinish.current = null;
    }
  };
  const openModal = (item, event) => {
    lastTriggerRef.current = event?.currentTarget || null;
    // Never preselect: the user chooses a variant first, every time.
    setModalItem(item);
    setModalVariant(null);
    setModalQty(1);
  };
  const closeModal = () => {
    setModalItem(null);
    lastTriggerRef.current?.focus?.();
  };
  useEffect(() => {
    if (!modalItem) return undefined;
    modalCloseRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('modal-open');
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') {
        const sheet = document.querySelector('.sheet');
        const focusable = sheet ? [...sheet.querySelectorAll('button:not(:disabled), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')] : [];
        if (!focusable.length) return;
        const first = focusable[0]; const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalItem]);
  const sheets = copies * Math.ceil(pages / (duplex ? 2 : 1));
  const sheetsSaved = copies * pages - sheets;
  const activePreset = PRESETS.find(([, p]) => p.pages === pages && p.colour === colour
    && p.sides === sides && (p.finish === finish
      || (needsPunch && p.finish === 'spiral' && finish === 'staple'))
    && size === 'A4' && copies === 1 && !punching)?.[0];
  const applyPreset = (p) => {
    // Presets change print only — the stationery cart stays as added.
    setPages(p.pages); setColour(p.colour); setSides(p.sides);
    setSize('A4'); setCopies(1); setPunching(false);
    if (needsPunch && p.finish === 'spiral') {
      // Ring/lever file in cart: staple holds pages in the file, free
      // punching stays on; removing the file restores spiral.
      punchAutoFinish.current = 'spiral';
      setFinish('staple');
    } else {
      punchAutoFinish.current = null;
      setFinish(p.finish);
    }
  };
  return (
    <>
      <div className="calc-card reveal">
        <section className="calc-col calc-col-setup" aria-label="Print setup">
          <div className="calc-col-head">
            <span className="calc-step" aria-hidden="true">1</span>
            <h3>Print setup</h3>
            <small>{pages} pages · {sheets} sheet{sheets === 1 ? '' : 's'}</small>
          </div>
          <div className="calc-presets" role="group" aria-label="Quick presets">
            {PRESETS.map(([name, p]) => (
              <button key={name} type="button" aria-pressed={activePreset === name}
                className={activePreset === name ? 'preset-chip selected' : 'preset-chip'}
                onClick={() => applyPreset(p)}>{name}</button>
            ))}
          </div>
          <p className="calc-preset-note">Presets change print only — stationery below stays.</p>
          <Stepper label="Total pages" value={pages} min={1} onChange={(n) => { setPages(n); if (colour > n) setColour(n); }} />
          <Stepper label="Colour pages" value={colour} max={pages} onChange={setColour} />
          <Stepper label="Copies" value={copies} min={1} max={20} onChange={setCopies} />
          <div className="calc-pair">
            <Segmented label="Sides" hint={duplex ? `B/W ${fmtMoney(bwRate)}/side` : undefined}
              value={sides} onChange={setSides}
              options={[['single', 'Single side'], ['duplex', 'Back-to-back']]} />
            <Segmented label="Paper size" hint={size === 'A3' ? 'print rates double' : undefined}
              value={size} onChange={setSize}
              options={[['A4', 'A4'], ['A3', 'A3']]} />
          </div>
          <Segmented label="Finish" hint={needsPunch ? 'per copy · spiral off while a ring / lever file is added' : 'per copy'}
            value={finish} onChange={(v) => { setFinish(v); if (v === 'spiral') setPunching(false); }}
            options={FINISHES.map(([v, text, price]) => [v, price ? `${text} ${fmtMoney(price)}` : text,
              v === 'spiral' && needsPunch])} />
          <Segmented label="Hole punching"
            hint={finish === 'spiral' ? 'not needed with spiral binding'
              : needsPunch ? 'free with your ring / lever file' : 'for file, per copy'}
            value={punchOn ? 'punch' : 'none'}
            onChange={(v) => setPunching(v === 'punch')}
            options={[['none', 'None', needsPunch], ['punch', '2-hole punching — Free', finish === 'spiral']]} />
          <p className="calc-free-note">Stapling and 2-hole punching are always <strong>free</strong>.</p>
        </section>
        <section className="calc-col calc-col-price" aria-label="Your price">
          <div className="calc-col-head">
            <span className="calc-step" aria-hidden="true">2</span>
            <h3>Your price</h3>
            <small>Exact, before you order</small>
          </div>
          <ul className="calc-lines">
            <li><span>{bwPages} B/W {size} pages × {fmtMoney(bwRate)}{duplex ? ' (back-to-back)' : ''}</span><span>{fmtMoney(bwPages * bwRate)}</span></li>
            <li><span>{colour} colour {size} pages × {fmtMoney(colourRate)}</span><span>{fmtMoney(colour * colourRate)}</span></li>
            {finish !== 'none' && <li><span>{finishLabel === 'Spiral' ? 'Spiral binding' : finishLabel.replace(' — Free', '')}{copies > 1 && finishPrice > 0 ? ' (per copy)' : ''}</span><span>{finishPrice > 0 ? fmtMoney(finishPrice) : 'Free'}</span></li>}
            {punchOn && <li><span>2-hole punching</span><span>Free</span></li>}
            {copies > 1 && <li><span>× {copies} copies</span><span>{fmtMoney(perCopy)} each</span></li>}
            <li className="calc-sheets">
              <span>{sheets} sheet{sheets === 1 ? '' : 's'} used{duplex && sheetsSaved > 0 ? ` · saves ${sheetsSaved} sheet${sheetsSaved === 1 ? '' : 's'} vs single side` : ''}</span>
              <span>{duplex ? 'Back-to-back' : 'Single side'}</span>
            </li>
            <li className="calc-subtotal"><span>Print subtotal</span><span>{fmtMoney(printTotal)}</span></li>
            {stationeryTotal > 0 && (
              <li className="calc-subtotal"><span>Stationery subtotal</span><span>{fmtMoney(stationeryTotal)}</span></li>
            )}
          </ul>
          <p className="calc-savings">
            {savings > 0
              ? <>Colour scan: only {colour} of {pages} pages pay the colour rate — you save <strong>{fmtMoney(savings)}</strong> vs all-colour ({fmtMoney(allColourTotal)}).</>
              : <>Every page is colour, so every page pays the colour rate.</>}
          </p>
          <div className="calc-price-foot">
            <p className="calc-total"><span>Total</span><strong><AnimatedAmount value={total} /></strong></p>
            <button className="btn primary big calc-cta" onClick={() => setView('order')}>Order at this price <span className="btn-arrow" aria-hidden="true">→</span></button>
            <p className="calc-rates-note">Usual campus rates — B/W {fmtMoney(RATES.bw)}/page, colour {fmtMoney(RATES.colour)}/page, binding {fmtMoney(RATES.binding)}. Shop total confirmed before ordering.</p>
          </div>
        </section>
      </div>

      <section className="stationery-section" aria-label="Stationery">
        <div className="stationery-section-head">
          <h2>Add stationery</h2>
          <p className="stationery-section-sub">Indian brands · joins your print total</p>
        </div>
        <div className="shop-grid">
          {STATIONERY.map((item) => {
            const qty = itemQty(item.id);
            const from = Math.min(...item.variants.map((v) => v.price));
            return (
              <article key={item.id}
                className={`shop-card${qty > 0 ? ' selected' : ''}`}
                onClick={(e) => openModal(item, e)}>
                {qty > 0 && <span className="shop-badge" aria-hidden="true">{qty}</span>}
                <span className="shop-icon"><svg {...iconProps}>{item.icon}</svg></span>
                <span className="shop-meta">
                  <h3 className="shop-name">{item.name}</h3>
                  <p className="shop-from">from {fmtMoney(from)} · {item.variants.length} options</p>
                </span>
                <button type="button" className="shop-add"
                  aria-label={`Add ${item.name}, from ${fmtMoney(from)}${qty ? `, ${qty} added` : ''}`}
                  onClick={(e) => { e.stopPropagation(); openModal(item, e); }}>
                  {qty > 0 ? 'Edit' : 'Add'}
                </button>
              </article>
            );
          })}
        </div>

        <div className="cart-strip" aria-label="Stationery added">
          {cartLines.length > 0 && (
            <ul className="cart-lines">
              {cartLines.map(({ item, variant, qty }) => (
                <li key={`${item.id}:${variant.id}`} className="cart-line">
                  <span className="cart-line-name">
                    {item.name} · {variant.label}
                    <small>{fmtMoney(variant.price)} each</small>
                  </span>
                  <span className="cart-line-qty">
                    <button type="button" aria-label={`Decrease ${item.name} ${variant.label}`}
                      onClick={() => setQty(item, variant, qty - 1)}>−</button>
                    <span aria-label={`Quantity ${qty}`}>{qty}</span>
                    <button type="button" aria-label={`Increase ${item.name} ${variant.label}`}
                      disabled={qty >= 10}
                      onClick={() => setQty(item, variant, qty + 1)}>+</button>
                  </span>
                  <span className="cart-line-total">{fmtMoney(qty * variant.price)}</span>
                  <button type="button" className="cart-remove"
                    aria-label={`Remove ${item.name} ${variant.label}`}
                    onClick={() => setQty(item, variant, 0)}>×</button>
                </li>
              ))}
            </ul>
          )}
          <div className="cart-strip-foot">
            <p className="cart-totals">
              <span>Stationery <strong>{fmtMoney(stationeryTotal)}</strong></span>
              <span>Grand total <strong>{fmtMoney(total)}</strong></span>
            </p>
            <button className="btn primary big cart-cta" onClick={() => setView('order')}>
              Order at this price <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </section>

      {modalItem && (
        <div className="sheet-backdrop" onClick={closeModal}>
          <div className="sheet" role="dialog" aria-modal="true"
            aria-label={`Choose ${modalItem.name}`}
            onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h3>{modalItem.name}</h3>
              <button type="button" ref={modalCloseRef} className="sheet-close"
                aria-label={`Close ${modalItem.name} options`} onClick={closeModal}>×</button>
            </div>
            <div className="sheet-variants" role="radiogroup" aria-label={`${modalItem.name} options`}>
              {modalItem.variants.map((v) => {
                const inCart = cart[`${modalItem.id}:${v.id}`] || 0;
                const selected = modalVariant?.id === v.id;
                return (
                  <button key={v.id} type="button" role="radio" aria-checked={selected}
                    className={`sheet-variant${selected ? ' selected' : ''}`}
                    onClick={() => {
                      setModalVariant(v);
                      setModalQty(inCart > 0 ? inCart : 1);
                    }}>
                    <span className="sheet-radio" aria-hidden="true" />
                    {v.dot && <span className="variant-dot" style={{ background: v.dot }} aria-hidden="true" />}
                    <span className="sheet-variant-label">
                      {v.label}
                      {v.sub && <small>{v.sub}</small>}
                      {inCart > 0 && <small className="sheet-incart">{inCart} in your total</small>}
                    </span>
                    <span className="sheet-variant-price">{fmtMoney(v.price)}</span>
                  </button>
                );
              })}
            </div>
            {modalVariant?.punch && (
              <p className="sheet-punch-hint">This file needs punched pages — 2-hole punching is free and turns on for your print.</p>
            )}
            {modalItem.note && <p className="sheet-note">{modalItem.note}</p>}
            <div className="sheet-foot">
              <div className="qty-stepper sheet-qty">
                <button type="button" aria-label={`Decrease ${modalItem.name} quantity`}
                  disabled={!modalVariant || modalQty <= 0}
                  onClick={() => setModalQty(Math.max(0, modalQty - 1))}>−</button>
                <span className="stepper-value" aria-label={`Quantity ${modalQty}`}>{modalQty}</span>
                <button type="button" aria-label={`Increase ${modalItem.name} quantity`}
                  disabled={!modalVariant || modalQty >= 10}
                  onClick={() => setModalQty(Math.min(10, modalQty + 1))}>+</button>
              </div>
              <button type="button" className="btn primary big sheet-add" disabled={!modalVariant}
                onClick={() => { if (!modalVariant) return; setQty(modalItem, modalVariant, modalQty); closeModal(); }}>
                {!modalVariant
                  ? 'Choose an option'
                  : modalQty === 0
                    ? 'Remove from total'
                    : <>Add to total · {fmtMoney(modalQty * modalVariant.price)}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Straight product UI panel: the order, priced and ready. Example data,
// labelled as such; numbers right-aligned like a real receipt.
function ProductPanel() {
  return (
    <div className="product-panel hero-anim" style={{ animationDelay: '120ms' }} role="img"
      aria-label="Example InstPrint order: DBMS Assignment PDF, 12 pages with 3 colour pages, A4 single side, staple and 2-hole punching free, ring file and Cello Butterflow pen added, total 138 rupees, ready to collect with OTP 482913">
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

// Animated order journey under the hero rates: five glass steps joined by
// a gold line that draws itself on load. CSS only, staggered icon pops.
const journey = [
  { title: 'Upload', note: 'PDF from your phone', badge: 'Any file',
    icon: <><path d="M12 16V4m0 0 4 4m-4-4L8 8" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></> },
  { title: 'Colour scan', note: 'Only colour pages counted', badge: 'Page by page',
    icon: <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3M8.5 11h5M11 8.5v5" /></> },
  { title: 'Exact price', note: 'Total before you print', badge: 'No surprises',
    icon: <><path d="M6 3h12M6 8h12M9 13c6 0 6-5 0-5H6l6.5 13" /></> },
  { title: 'Printing', note: 'Shop gets it ready', badge: 'Skip the queue',
    icon: <><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><path d="M6 14h12v7H6z" /></> },
  { title: 'OTP pickup', note: 'Collect with your code', badge: '6-digit OTP',
    icon: <><circle cx="8" cy="15.5" r="4.5" /><path d="m11.2 12.3 8.3-8.3M17 6.5l2.5 2.5M14 9.5l2 2" /></> },
];

function OrderJourney() {
  return (
    <div className="journey hero-anim" style={{ animationDelay: '260ms' }}>
      <div className="journey-head">
        <span className="journey-label">Your order journey</span>
        <span className="journey-badges" aria-hidden="true">
          <span>Price first</span><span>Pay at pickup</span><span>No queue</span>
        </span>
      </div>
      <ol className="journey-steps">
        {journey.map((s, i) => (
          <li className="journey-step" key={s.title} style={{ animationDelay: `${350 + i * 140}ms` }}>
            <span className="journey-icon" aria-hidden="true" style={{ animationDelay: `${350 + i * 140}ms` }}>
              <svg {...iconProps}>{s.icon}</svg>
            </span>
            <strong>{s.title}</strong>
            <span className="journey-note">{s.note}</span>
            <span className="journey-badge">{s.badge}</span>
          </li>
        ))}
      </ol>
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
            <p className="hero-eyebrow hero-anim">Campus printing, without the queue</p>
            <h1 className="hero-anim">From PDF to paper. Fast.</h1>
            <p className="hero-sub hero-anim" style={{ animationDelay: '60ms' }}>
              Upload from your phone, see the exact price, and collect from
              your campus shop with an OTP. No queue, no surprises.
            </p>
            <div className="hero-cta-actions hero-anim" style={{ animationDelay: '120ms' }}>
              <button className="btn primary big" onClick={() => setView('order')}>Upload &amp; print <span className="btn-arrow" aria-hidden="true">→</span></button>
              <button className="btn big outline-dark" onClick={() => setView('shops')}>View shops &amp; rates</button>
            </div>
            <p className="hero-rates hero-anim" style={{ animationDelay: '180ms' }}>
              <span>B/W <strong>₹2</strong>/page</span>
              <span>Colour <strong>₹10</strong>/page</span>
              <span>Binding <strong>₹40</strong></span>
              <span>Staple &amp; punching <strong>Free</strong></span>
              <span>Stationery from <strong>₹5</strong></span>
            </p>
          </div>
          <ProductPanel />
        </div>
        <OrderJourney />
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
        <p className="section-sub mobile-sub reveal">Students skip the queue. Shops get orders ready to print.</p>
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
        <p className="section-sub mobile-sub reveal">Four steps, from your phone to the shop counter.</p>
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
