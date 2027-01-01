// One link: previous website richness + student/vendor login prominent.
// Root #/ hero (example panel, six rates), login panels, services,
// features, how it works, shop band, FAQ, footer wordmark.
import { useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import { ExamplePanel, FeaturesGrid, ServicesGrid } from '../components/app-content.jsx';
import { setSession } from '../services/session.js';
import { handlePhonePaste, sanitizePhoneInput } from '../utils/validate.js';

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

function LoginPanel({ role, title, text, nameLabel, namePlaceholder, cta, go }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const valid = phone.length === 10;
  const open = (withPhone) => {
    setSession(role, withPhone ? phone : '', name);
    go(role === 'student' ? '#/app' : '#/partner');
  };
  return (
    <section className="login-panel" aria-label={title}>
      <h2>{title}</h2>
      <p>{text}</p>
      <label className="login-field"><span>{nameLabel}</span>
        <input autoComplete={role === 'student' ? 'name' : 'organization'} maxLength={60}
          placeholder={namePlaceholder} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="login-field"><span>Phone number</span>
        <span className="phone-field"><span aria-hidden="true">+91</span>
          <input inputMode="numeric" autoComplete="tel-national" maxLength={10}
            placeholder="Phone number" aria-label={`${title} phone number`} value={phone}
            onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))} onPaste={(e) => handlePhonePaste(e, setPhone)} />
          {valid && <span className="phone-tick" aria-label="Phone number looks good">✓</span>}
        </span>
      </label>
      <button type="button" className="btn primary big block shine-btn" disabled={!valid} onClick={() => open(true)}>
        {cta} <span className="btn-arrow" aria-hidden="true">→</span>
      </button>
      <button type="button" className="text-btn login-skip" onClick={() => open(false)}>Continue without number</button>
    </section>
  );
}

export default function PublicHome({ go }) {
  const [loginRole, setLoginRole] = useState('student');
  const setView = (view) => go({
    home: '#/', order: '#/app/print', shops: '#/app', track: '#/app/orders',
    groups: '#/app', desk: '#/partner',
  }[view] || '#/');
  const scrollLogin = () => document.getElementById('login')?.scrollIntoView({ behavior: 'smooth' });
  return (
    <>
      <Header view="home" setView={setView} />
      <main className="home">
        <section className="hero login-hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="hero-eyebrow hero-anim">Campus printing, without the queue</p>
              <h1 className="hero-anim">From PDF to paper. Fast.</h1>
              <p className="hero-sub hero-anim" style={{ animationDelay: '60ms' }}>
                Upload from your phone, see the exact price, and collect from
                your campus shop with an OTP. No queue, no surprises.
              </p>
              <div className="hero-cta-actions hero-anim" style={{ animationDelay: '120ms' }}>
                <button className="btn primary big shine-btn" onClick={() => { setLoginRole('student'); scrollLogin(); }}>Student login <span className="btn-arrow" aria-hidden="true">→</span></button>
                <button className="btn big outline-dark" onClick={() => { setLoginRole('vendor'); scrollLogin(); }}>Vendor login</button>
              </div>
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
            <ExamplePanel />
          </div>
          <div className="login-wrap" id="login">
            <div className="login-switch" data-role={loginRole} role="tablist" aria-label="Choose login type">
              <span className="login-switch-thumb" aria-hidden="true" />
              <button type="button" role="tab" aria-selected={loginRole === 'student'} onClick={() => setLoginRole('student')}>Student</button>
              <button type="button" role="tab" aria-selected={loginRole === 'vendor'} onClick={() => setLoginRole('vendor')}>Vendor</button>
            </div>
            <div className="login-grid login-single">
              {loginRole === 'student'
                ? <LoginPanel key="student" role="student" title="Student login" text="Print, track and collect with an OTP."
                    nameLabel="Your name" namePlaceholder="Your name" cta="Open student page" go={go} />
                : <LoginPanel key="vendor" role="vendor" title="Vendor login" text="Orders, items and earnings in one queue."
                    nameLabel="Shop name" namePlaceholder="Shop name" cta="Open vendor page" go={go} />}
            </div>
          </div>
        </section>

        <section className="section rich-home">
          <ServicesGrid rates={RATES} onPick={scrollLogin} />
        </section>
        <section className="section rich-home">
          <FeaturesGrid />
        </section>
        <section className="section">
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
          <div className="band-inner">
            <h2>Run a print shop near campus?</h2>
            <p className="lead">Add your shop with your own rates and timings. Orders arrive with the
              file, page count and total already calculated. Mark Printing, then
              Ready, and hand over against the customer OTP.</p>
            <div className="hero-actions">
              <button className="btn on-dark big" onClick={scrollLogin}>Vendor login <span className="btn-arrow" aria-hidden="true">→</span></button>
              <button className="btn outline-dark big" onClick={() => go('#/partner')}>Open Shop Desk</button>
            </div>
          </div>
        </section>
        <section className="section faq-section">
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
