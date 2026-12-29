import { useEffect, useRef, useState } from 'react';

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
  const [showCta, setShowCta] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowCta(window.scrollY > 260);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <main ref={rootRef} className="home">
      <section className="hero">
        <div className="hero-inner">
          <div>
            <h1 className="hero-anim" style={{ animationDelay: '0ms' }}>Upload your PDF. We print it at your campus shop.</h1>
            <p className="lead hero-anim" style={{ animationDelay: '90ms' }}>
              Send assignments, notes and project reports from your phone. See the exact
              price first, then collect your printout with an OTP when it is ready —
              no waiting in the shop queue.
            </p>
            <div className="hero-actions hero-anim" style={{ animationDelay: '180ms' }}>
              <button className="btn primary big" onClick={() => setView('order')}>Start print order</button>
              <button className="btn big" onClick={() => setView('shops')}>See shops and rates</button>
            </div>
            <div className="price-strip">
              <div className="price-pop" style={{ animationDelay: '280ms' }}><strong>₹2</strong><span>Black &amp; white page</span></div>
              <div className="price-pop" style={{ animationDelay: '370ms' }}><strong>₹10</strong><span>Colour page</span></div>
              <div className="price-pop" style={{ animationDelay: '460ms' }}><strong>₹40</strong><span>Spiral binding</span></div>
            </div>
          </div>
          <figure className="photo hero-photo">
            <img
              src="https://images.pexels.com/photos/7014408/pexels-photo-7014408.jpeg?auto=compress&cs=tinysrgb&w=960"
              srcSet="https://images.pexels.com/photos/7014408/pexels-photo-7014408.jpeg?auto=compress&cs=tinysrgb&w=640 640w, https://images.pexels.com/photos/7014408/pexels-photo-7014408.jpeg?auto=compress&cs=tinysrgb&w=960 960w, https://images.pexels.com/photos/7014408/pexels-photo-7014408.jpeg?auto=compress&cs=tinysrgb&w=1280 1280w"
              sizes="(max-width: 719px) 100vw, 540px"
              alt="A student collecting freshly printed pages from a printer"
              fetchPriority="high"
            />
          </figure>
        </div>
      </section>

      <section className="section">
        <h2>How it works</h2>
        <div className="grid four steps-wrap">
          {steps.map(([title, text], i) => (
            <article className="card step-card reveal" key={title} style={{ transitionDelay: `${i * 110}ms` }}>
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
              src="https://images.unsplash.com/photo-1561070791-2526d30994b5?w=960&q=80&auto=format&fit=crop"
              srcSet="https://images.unsplash.com/photo-1561070791-2526d30994b5?w=640&q=80&auto=format&fit=crop 640w, https://images.unsplash.com/photo-1561070791-2526d30994b5?w=960&q=80&auto=format&fit=crop 960w, https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1280&q=80&auto=format&fit=crop 1280w"
              sizes="(max-width: 719px) 100vw, 540px"
              alt="Printed colour charts and colour swatches laid out on a desk"
              loading="lazy"
            />
          </figure>
        </div>
      </section>

      <section className="section">
        <h2>Why students use InstPrint</h2>
        <div className="grid two">
          {whyPoints.map(([title, text], i) => (
            <article className="card feature-card reveal" key={title} style={{ transitionDelay: `${i * 80}ms` }}>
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
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=960&q=80&auto=format&fit=crop"
              srcSet="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=640&q=80&auto=format&fit=crop 640w, https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=960&q=80&auto=format&fit=crop 960w, https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1280&q=80&auto=format&fit=crop 1280w"
              sizes="(max-width: 719px) 100vw, 540px"
              alt="Students on campus working together with a laptop and printed notes"
              loading="lazy"
            />
          </figure>
        </div>
      </section>

      <section className="section narrow">
        <h2>Common questions</h2>
        <div className="faq-list">
          {faqs.map(([q, a], i) => (
            <details className="reveal" key={q} style={{ transitionDelay: `${i * 60}ms` }}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className={showCta ? 'mobile-cta show' : 'mobile-cta'} aria-hidden={!showCta}>
        <button className="btn primary big" onClick={() => setView('order')}>Start print order</button>
      </div>
    </main>
  );
}
