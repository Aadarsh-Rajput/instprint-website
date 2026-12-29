import { useEffect, useRef, useState } from 'react';

const steps = [
  ['📤', 'Upload your file', 'Add your assignment PDF or photo from your phone. InstPrint counts the pages and finds the colour pages automatically.'],
  ['🎨', 'Smart colour scan', 'Every page is checked in your browser, so you pay the colour rate only for pages that actually use colour.'],
  ['🧾', 'See the exact price', 'Copies, single or double side, binding, lamination — the full price is calculated from shop rates before you order.'],
  ['🔐', 'Collect with OTP', 'Track Placed → Printing → Ready live, then collect by showing your pickup OTP. No queue, no confusion.'],
];

const features = [
  ['🎨', 'Smart colour detection', 'Page-by-page PDF scan separates colour from black-and-white, so a 40-page report with 3 colour pages is priced fairly.'],
  ['💸', 'Exact pricing, upfront', 'Live price from the shop’s own rates — copies, duplex, binding, stapling, lamination. No surprises at the counter.'],
  ['📍', 'Live order tracking', 'Watch your order move from received to printing to ready, from your hostel room or the canteen.'],
  ['🔐', 'OTP-verified pickup', 'Every order gets a pickup OTP, so your printout goes only to you — even in the assignment-deadline rush.'],
  ['👥', 'Group printing & bill split', 'Create a group, share the code, everyone adds their file. The bill splits per member automatically.'],
  ['🖥️', 'Shop Desk for owners', 'Print shops get a live order queue, file download, status controls and OTP handover — all from one screen.'],
];

const faqs = [
  ['How is the price calculated?', 'Black-and-white pages and colour pages have different rates. InstPrint scans your PDF page by page, so you only pay the colour rate for pages that actually use colour.'],
  ['Do I need to stand in the shop queue?', 'No. Send the order from anywhere, track its status, and come only when it shows Ready.'],
  ['Can our group print together?', 'Yes. Create a group, share the group code, and everyone adds their file. The bill is split per member.'],
  ['I run a print shop. How do I join?', 'Open the Shops page, add your shop with your rates and a PIN, then use Shop Desk to manage incoming orders.'],
];

const tickerItems = [
  'Assignment printing', 'Colour pages ₹10', 'B/W pages ₹2', 'Spiral binding ₹40',
  'Lamination ₹30', 'OTP pickup', 'Group bill split', 'Live tracking',
  'Project reports', 'Lab manuals', 'Notes & photocopies', 'No queue, ever',
];

const stats = [
  [2, '₹', 'per B/W page onwards'],
  [10, '₹', 'per colour page'],
  [4, '', 'steps from upload to pickup'],
  [0, '', 'minutes standing in queue'],
];

const orderStages = ['Order received', 'Printing', 'Ready to collect'];

// Reveal-on-scroll: adds .in to .reveal elements as they enter the viewport.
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
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

function CountUp({ end, prefix }) {
  // Start part-way to the final value and animate immediately on mount, so
  // the hero never sits on (or flashes) a wrong 0 / ₹0 while waiting for a
  // scroll trigger. The genuine 0 stat ("minutes in queue") stays 0.
  const from = Math.round(end * 0.5);
  const [value, setValue] = useState(from);
  useEffect(() => {
    if (end === from) { setValue(end); return undefined; }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 900);
      setValue(Math.round(from + (end - from) * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [end, from]);
  return <span>{prefix}{value}</span>;
}

function LiveOrderCard() {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStage((s) => (s + 1) % orderStages.length), 2200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="live-card" data-stage={stage} aria-hidden="true">
      <div className="live-card-head">
        <span className="pulse-dot" />
        <strong>Live order · IP-8K2QX</strong>
        <span className="live-card-price">₹86</span>
      </div>
      <p className="live-card-file">📄 DBMS_Assignment_4.pdf · 32 pages · 5 colour</p>
      <div className="live-progress">
        <span style={{ width: `${((stage + 1) / orderStages.length) * 100}%` }} />
      </div>
      <p className="live-status" key={stage}>● {orderStages[stage]}</p>
      <ol className="live-stages">
        {orderStages.map((label, i) => (
          <li key={label} className={i <= stage ? 'done' : ''}>{label}</li>
        ))}
      </ol>
      <p className="live-card-otp">Pickup OTP <strong>4 8 2 1</strong></p>
    </div>
  );
}

function PrinterArt() {
  return (
    <div className="printer-art" aria-hidden="true">
      <div className="printer-paper-in">
        <span /><span /><span className="colour-line" /><span />
      </div>
      <div className="printer-body">
        <span className="printer-light" />
        <span className="printer-slot" />
      </div>
      <div className="printer-paper-out">
        <span /><span className="colour-line" /><span /><span />
      </div>
    </div>
  );
}

export default function Home({ setView }) {
  const rootRef = useReveal();
  return (
    <main ref={rootRef} className="home">
      <section className="hero">
        <div className="hero-blob blob-a" aria-hidden="true" />
        <div className="hero-blob blob-b" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-text">
            <p className="eyebrow"><span className="pulse-dot" /> Campus printing, without the queue</p>
            <h1>Print from your phone.<br />Collect when it is <span className="grad-text">ready.</span></h1>
            <p className="lead">
              Upload your assignment, let InstPrint find the colour pages and calculate the
              exact price, send it to a campus print shop, and collect with an OTP.
            </p>
            <div className="hero-actions">
              <button className="btn primary big" onClick={() => setView('order')}>Start a print order →</button>
              <button className="btn big ghost" onClick={() => setView('shops')}>Find a shop</button>
            </div>
            <ul className="hero-points">
              <li>✓ Exact page-wise price</li>
              <li>✓ Live order status</li>
              <li>✓ OTP-verified pickup</li>
            </ul>
            <div className="hero-stats">
              {stats.map(([end, prefix, label]) => (
                <div className="hero-stat" key={label}>
                  <strong><CountUp end={end} prefix={prefix} /></strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-visual">
            <figure className="photo-card main-photo">
              <img
                src="https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=1200&q=80&auto=format&fit=crop"
                alt="A modern colour printer ready for student print jobs"
              />
              <figcaption>Your campus shop, one tap away</figcaption>
            </figure>
            <figure className="photo-card small-photo">
              <img
                src="https://images.unsplash.com/photo-1571260899304-425eee4c7efc?w=800&q=80&auto=format&fit=crop"
                alt="Students in a classroom with their printed notes"
              />
              <figcaption>Notes ready before the lecture</figcaption>
            </figure>
            <span className="float-chip chip-a">🎨 5 colour pages found</span>
            <span className="float-chip chip-b">🧾 Exact total ₹86</span>
            <LiveOrderCard />
            <PrinterArt />
          </div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...tickerItems, ...tickerItems].map((item, i) => (
            <span key={i}>{item}<em>✦</em></span>
          ))}
        </div>
      </div>

      <section className="section">
        <p className="eyebrow center reveal">How it works</p>
        <h2 className="center reveal">Upload to pickup in <span className="grad-text">four steps</span></h2>
        <div className="grid four">
          {steps.map(([icon, title, text], i) => (
            <article className="card step-card reveal" style={{ '--d': `${i * 0.1}s` }} key={title}>
              <span className="step-icon">{icon}</span>
              <span className="step-num">{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section band-cream">
        <div className="split">
          <figure className="photo-card reveal">
            <img
              src="https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=80&auto=format&fit=crop"
              alt="Colour swatches and design charts used for colour printing"
            />
            <figcaption>Colour only where colour actually is</figcaption>
          </figure>
          <div className="reveal">
            <p className="eyebrow">Typical campus rates</p>
            <h2>Know the price <span className="grad-text">before</span> you reach the counter</h2>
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
            <button className="btn primary" onClick={() => setView('order')}>Check my document price →</button>
          </div>
        </div>
      </section>

      <section className="section">
        <p className="eyebrow center reveal">Why InstPrint</p>
        <h2 className="center reveal">Built for <span className="grad-text">deadline day</span></h2>
        <div className="grid three">
          {features.map(([icon, title, text], i) => (
            <article className="card feature-card reveal" style={{ '--d': `${(i % 3) * 0.1}s` }} key={title}>
              <span className="step-icon">{icon}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section band-navy">
        <div className="split">
          <div className="reveal">
            <p className="eyebrow light">For print shops</p>
            <h2>Run your shop queue from <span className="grad-text">one screen</span></h2>
            <p className="lead light">
              Orders arrive with files, page counts and exact totals. Accept, print, mark ready,
              and hand over with OTP verification — no WhatsApp chaos, no lost files.
            </p>
            <div className="hero-actions">
              <button className="btn primary big" onClick={() => setView('shops')}>Add your shop</button>
              <button className="btn big ghost-light" onClick={() => setView('desk')}>Open Shop Desk</button>
            </div>
          </div>
          <figure className="photo-card reveal">
            <img
              src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=80&auto=format&fit=crop"
              alt="Students studying together in the campus library"
            />
            <figcaption>Students order from anywhere on campus</figcaption>
          </figure>
        </div>
      </section>

      <section className="section narrow">
        <p className="eyebrow center reveal">Common questions</p>
        <h2 className="center reveal">Good to <span className="grad-text">know</span></h2>
        <div className="faq-list">
          {faqs.map(([q, a]) => (
            <details className="reveal" key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="cta-band reveal">
        <div className="hero-blob blob-a" aria-hidden="true" />
        <h2>Assignment due tomorrow?</h2>
        <p>Upload it now, collect it when it is ready. That is the whole job.</p>
        <button className="btn primary big" onClick={() => setView('order')}>Start a print order →</button>
      </section>
    </main>
  );
}
