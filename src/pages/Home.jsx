import { useEffect, useRef } from 'react';

const steps = [
  ['Upload your file', 'Choose your assignment PDF or photo from your phone. InstPrint counts the pages for you.'],
  ['Check the price', 'Colour pages are detected page by page, so you pay the colour rate only where colour is actually used. Pick copies, binding or lamination and see the total.'],
  ['Send it to the shop', 'Choose a campus print shop and place the order. You pay at the shop when you collect.'],
  ['Collect with your OTP', 'Track the order on this website. When it shows Ready, go to the shop and give your pickup OTP.'],
];

const whyPoints = [
  ['No standing in the queue', 'Order from your hostel or classroom. Come to the shop only when your order shows Ready.'],
  ['Price known before printing', 'The total is calculated from the shop rates before you order — copies, double-sided, binding and lamination included.'],
  ['Colour charged fairly', 'A 40-page report with 3 colour pages is billed for 3 colour pages, not 40.'],
  ['Group orders, clear split', 'Create a group, share the code, and each member\'s pages and share of the bill are listed clearly.'],
];

const faqs = [
  ['How is the price calculated?', 'Black-and-white pages and colour pages have different rates. InstPrint checks your PDF page by page, so you only pay the colour rate for pages that actually use colour. Binding, lamination and stapling are added only if you select them.'],
  ['When do I pay?', 'At the shop, when you collect your printout. The exact total is shown before you place the order.'],
  ['How do I collect my order?', 'Track your order with the order code and your phone number. When the status shows Ready, go to the shop and tell them your pickup OTP.'],
  ['Can our group print together?', 'Yes. Create a group on the Groups page, share the group code, and add each member\'s pages and amount so the bill split is clear.'],
  ['I run a print shop. How do I join?', 'Open the Shops page, add your shop with your rates, timings and a 4-digit PIN. Then use Shop Desk to see orders, download files and update status.'],
];

// Fade sections in gently as they scroll into view. Nothing else moves.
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
      { threshold: 0.1 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

export default function Home({ setView }) {
  const rootRef = useReveal();
  return (
    <main ref={rootRef} className="home">
      <section className="hero">
        <div className="hero-inner">
          <div>
            <h1>Upload your PDF. We print it at your campus shop.</h1>
            <p className="lead">
              Send assignments, notes and project reports from your phone. See the exact
              price first, then collect your printout with an OTP when it is ready —
              no waiting in the shop queue.
            </p>
            <div className="hero-actions">
              <button className="btn primary big" onClick={() => setView('order')}>Start print order</button>
              <button className="btn big" onClick={() => setView('shops')}>See shops and rates</button>
            </div>
            <div className="price-strip">
              <div><strong>₹2</strong><span>Black &amp; white page</span></div>
              <div><strong>₹10</strong><span>Colour page</span></div>
              <div><strong>₹40</strong><span>Spiral binding</span></div>
            </div>
          </div>
          <figure className="photo">
            <img
              src="https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=1200&q=80&auto=format&fit=crop"
              alt="A colour printer printing a page in a print shop"
            />
          </figure>
        </div>
      </section>

      <section className="section">
        <h2>How it works</h2>
        <div className="grid four">
          {steps.map(([title, text], i) => (
            <article className="card step-card reveal" key={title}>
              <span className="step-num">{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section band-soft">
        <div className="split">
          <div className="reveal">
            <h2>Price list</h2>
            <p>Each shop sets its own rates. These are the usual campus rates — the exact total for your document is shown before you order.</p>
            <ul className="rate-list">
              <li><span>Black &amp; white page</span><span>₹2</span></li>
              <li><span>Colour page</span><span>₹10</span></li>
              <li><span>Spiral binding</span><span>₹40</span></li>
              <li><span>Lamination</span><span>₹30</span></li>
              <li><span>Stapling</span><span>₹5</span></li>
            </ul>
            <button className="btn primary" onClick={() => setView('order')}>Check my document price</button>
          </div>
          <figure className="photo reveal">
            <img
              src="https://images.unsplash.com/photo-1571260899304-425eee4c7efc?w=1200&q=80&auto=format&fit=crop"
              alt="Students in a classroom with printed notes"
              loading="lazy"
            />
          </figure>
        </div>
      </section>

      <section className="section">
        <h2>Why students use InstPrint</h2>
        <div className="grid two">
          {whyPoints.map(([title, text]) => (
            <article className="card feature-card reveal" key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section band-solid">
        <div className="split">
          <div className="reveal">
            <h2>For print shop owners</h2>
            <p className="lead">
              Add your shop with your own rates and timings. Orders come in with the file,
              page count and total already calculated. Mark them Printing and Ready, and
              hand over against the customer OTP.
            </p>
            <div className="hero-actions">
              <button className="btn on-dark big" onClick={() => setView('shops')}>Add your shop</button>
              <button className="btn outline-dark big" onClick={() => setView('desk')}>Open Shop Desk</button>
            </div>
          </div>
          <figure className="photo reveal">
            <img
              src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=80&auto=format&fit=crop"
              alt="Students studying together in the campus library"
              loading="lazy"
            />
          </figure>
        </div>
      </section>

      <section className="section narrow">
        <h2>Common questions</h2>
        <div className="faq-list">
          {faqs.map(([q, a]) => (
            <details className="reveal" key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="mobile-cta">
        <button className="btn primary big" onClick={() => setView('order')}>Start print order</button>
      </div>
    </main>
  );
}
