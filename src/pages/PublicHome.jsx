// One link: previous website richness + student/vendor login prominent.
// Root #/ hero (example panel, six rates), login panels, services,
// features, how it works, shop band, FAQ, footer wordmark.
import { useEffect, useRef, useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import { ExamplePanel, FeaturesGrid, ServicesGrid } from '../components/app-content.jsx';
import { EmailLoginForm } from '../components/app-ui.jsx';

const steps = [
  ['Upload your file', 'Choose your assignment PDF or photo from your phone. InstPrint counts the pages for you.'],
  ['Check the price', 'Colour pages are detected page by page, so you pay the colour rate only where colour is actually used.'],
  ['Send it to the shop', 'Choose a campus print shop and place the order. You pay at the shop when you collect.'],
  ['Collect with your OTP', 'Track the order here. When it shows Ready, go to the shop and give your pickup OTP.'],
];
const faqs = [
  ['How is the price calculated?', 'Black-and-white pages and colour pages have different rates. InstPrint checks your PDF page by page, so you only pay the colour rate for pages that actually use colour. Binding and lamination are added only if you select them. Staple and punching are free.'],
  ['When do I pay?', 'At the shop, when you collect your printout. The exact total is shown before you place the order.'],
  ['How do I collect my order?', 'Track your order in Orders. When the status shows Ready, go to the shop and tell them your pickup OTP.'],
  ['Can our group print together?', 'Yes. One student places the order for the group and shares the total before ordering, so the bill split stays clear.'],
  ['I run a print shop. How do I join?', 'Use Vendor login above. Set your rates, timings and stationery. Orders arrive in your queue with file, page count and total ready.'],
];
const RATES = { bw: 2, colour: 10, binding: 40, lamination: 30 };

function LoginCard({ role, setRole, go }) {
  const student = role === 'student';
  return (
    <section className="login-panel login-card-single" id="login" aria-label={student ? 'Student login' : 'Vendor login'}>
      <div className="login-switch login-switch-in" data-role={role} role="tablist" aria-label="Choose login type">
        <span className="login-switch-thumb" aria-hidden="true" />
        <button type="button" role="tab" aria-selected={student} onClick={() => setRole('student')}>Student</button>
        <button type="button" role="tab" aria-selected={!student} onClick={() => setRole('vendor')}>Vendor</button>
      </div>
      <h2>{student ? 'Student login' : 'Vendor login'}</h2>
      <p>6-digit OTP on email. No password.</p>
      <EmailLoginForm key={role} role={role}
        nameLabel={student ? 'Your name' : 'Shop name'}
        namePlaceholder={student ? 'Your name' : 'Shop name'}
        onGuest={() => go(student ? '#/app' : '#/partner')} />
    </section>
  );
}

export default function PublicHome({ go }) {
  const [loginRole, setLoginRole] = useState('student');
  const setView = (view) => go({
    home: '#/', order: '#/app/print', shops: '#/app', track: '#/app/orders',
    groups: '#/app', desk: '#/partner',
  }[view] || '#/');
  const scrollLogin = () => document.getElementById('login')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  const mainRef = useRef(null);
  useEffect(() => {
    const root = mainRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || !('IntersectionObserver' in window)) return undefined;
    const targets = [...root.querySelectorAll('.reveal')];
    targets.forEach((el) => el.classList.add('will-reveal'));
    // Reveal ONCE, then never hide again. The previous version toggled
    // .in both ways, so scrolling back up re-hid sections above the
    // viewport (opacity 0, shifted down, stagger delays) and they
    // flickered/jumped as they re-entered from the top — the
    // scroll-up bug. Sections already above the viewport (restored
    // scroll, fast flick) become visible instantly, no animation.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        } else if (e.boundingClientRect.bottom < 0) {
          e.target.classList.remove('will-reveal');
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -4% 0px' });
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <>
      <Header view="home" setView={setView} />
      <main className="home" ref={mainRef}>
        <section className="hero login-hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="hero-eyebrow hero-anim">Campus printing, without the queue</p>
              <h1 className="hero-anim">From PDF to paper. Fast.</h1>
              <p className="hero-sub hero-anim" style={{ animationDelay: '60ms' }}>
                Upload from your phone, see the exact price, and collect from
                your campus shop with an OTP. No queue, no surprises.
              </p>
            </div>
            <LoginCard role={loginRole} setRole={setLoginRole} go={go} />
            <div className="hero-rates-wrap">
              <p className="hero-rates hero-anim" style={{ animationDelay: '180ms' }}>
                <span>B/W <strong>₹2</strong>/page</span>
                <span>Colour <strong>₹10</strong>/page</span>
                <span>Binding <strong>₹40</strong></span>
                <span>Lamination <strong>₹30</strong></span>
                <span>Stationery from <strong>₹5</strong></span>
                <span>Staple &amp; punching <strong>Free</strong></span>
              </p>
              <p className="hero-note hero-anim" style={{ animationDelay: '240ms' }}>
                <span>Staple &amp; punching are free — upload once, see the total, and pay only when you collect.</span>
              </p>
            </div>
          </div>
          <button type="button" className="scroll-cue" aria-label="Scroll to services"
            onClick={() => document.getElementById('services')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>
            <span>Scroll</span><span className="scroll-cue-line" aria-hidden="true" />
          </button>
        </section>

        <section className="section rich-home reveal" id="services">
          <ServicesGrid rates={RATES} onPick={scrollLogin} />
        </section>
        <section className="section rich-home reveal">
          <FeaturesGrid />
        </section>
        <section className="section example-section reveal">
          <div className="section-head"><h2>See your exact price</h2></div>
          <ExamplePanel />
        </section>
        <section className="section reveal">
          <div className="section-head"><h2>How it works</h2></div>
          <p className="section-sub mobile-sub">Four steps, from your phone to the shop counter.</p>
          <ol className="steps-list">
            {steps.map(([title, text], i) => (
              <li className="step-row" key={title}><span className="step-num">{i + 1}</span>
                <div><h3>{title}</h3><p>{text}</p></div></li>
            ))}
          </ol>
        </section>
        <section className="band-solid">
          <div className="band-inner reveal">
            <h2>Run a print shop near campus?</h2>
            <p className="lead">Add your shop with your own rates and timings. Orders arrive with the
              file, page count and total already calculated. Mark Printing, then
              Ready, and hand over against the customer OTP.</p>
            <div className="hero-actions">
              <button className="btn glass-white big" onClick={() => { setLoginRole('vendor'); scrollLogin(); }}>Vendor login <span className="btn-arrow" aria-hidden="true">→</span></button>
            </div>
          </div>
        </section>
        <section className="section faq-section reveal">
          <div className="faq-layout">
            <div className="faq-intro"><h2>Common questions</h2>
              <p>Price, payment, pickup and group printing — short answers before you order.</p></div>
            <div className="faq-list">
              {faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            </div>
          </div>
        </section>
      </main>
      <Footer setView={setView} />
    </>
  );
}
