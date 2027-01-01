// One link, one login page. Root #/ is the perfect login page: two
// sections, Student login and Vendor login, in the previous premium
// design. Student login opens #/app, vendor login opens #/partner.
// Compact rates / how / FAQ below the login. No ordering on this page.
import { useState } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import { setSession } from '../services/session.js';

const steps = [
  ['Upload your file', 'Choose your PDF from your phone. Pages are counted for you.'],
  ['Check the price', 'Colour pages are detected page by page. Pay only for colour used.'],
  ['Send it to the shop', 'Place the order. Pay at the shop when you collect.'],
  ['Collect with your OTP', 'When it shows Ready, give your pickup OTP at the counter.'],
];

const faqs = [
  ['How is the price calculated?', 'B/W and colour pages have different rates. InstPrint checks your PDF page by page, so you pay the colour rate only where colour is used. Binding and lamination are added only if you select them. Staple and punching are free.'],
  ['When do I pay?', 'At the shop, when you collect. The exact total is shown before you order.'],
  ['I run a print shop. How do I join?', 'Use Vendor login above. Set your rates, timings and stationery. Orders arrive in your queue with file, page count and total ready.'],
];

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
      <label className="login-field">
        <span>{nameLabel}</span>
        <input autoComplete={role === 'student' ? 'name' : 'organization'} maxLength={60}
          placeholder={namePlaceholder} value={name}
          onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="login-field">
        <span>Phone number</span>
        <span className="phone-field">
          <span aria-hidden="true">+91</span>
          <input inputMode="numeric" autoComplete="tel-national" maxLength={10}
            placeholder="Phone number" aria-label={`${title} phone number`} value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} />
        </span>
      </label>
      <button type="button" className="btn primary big block" disabled={!valid} onClick={() => open(true)}>
        {cta} <span className="btn-arrow" aria-hidden="true">→</span>
      </button>
      <button type="button" className="text-btn login-skip" onClick={() => open(false)}>
        Continue without number
      </button>
    </section>
  );
}

export default function PublicHome({ go }) {
  const setView = (view) => go({
    home: '#/', order: '#/app/print', shops: '#/app', track: '#/app/orders',
    groups: '#/app', desk: '#/partner',
  }[view] || '#/');
  return (
    <>
      <Header view="home" setView={setView} />
      <main className="home">
        <section className="hero login-hero">
          <div className="hero-inner login-hero-inner">
            <div className="hero-copy login-hero-copy">
              <p className="hero-eyebrow hero-anim">Campus printing, without the queue</p>
              <h1 className="hero-anim">From PDF to paper. Fast.</h1>
              <p className="hero-sub hero-anim" style={{ animationDelay: '60ms' }}>
                Upload from your phone, see the exact price, collect with an OTP.
              </p>
              <p className="hero-rates hero-anim" style={{ animationDelay: '120ms' }}>
                <span>B/W <strong>₹2</strong>/page</span>
                <span>Colour <strong>₹10</strong>/page</span>
                <span>Binding <strong>₹40</strong></span>
                <span>Lamination <strong>₹30</strong></span>
                <span>Stationery from <strong>₹5</strong></span>
                <span>Staple &amp; punching <strong>Free</strong></span>
              </p>
            </div>
            <div className="login-grid hero-anim" style={{ animationDelay: '180ms' }}>
              <LoginPanel role="student" title="Student login"
                text="Print, track and collect with an OTP."
                nameLabel="Your name" namePlaceholder="Your name"
                cta="Open student page" go={go} />
              <LoginPanel role="vendor" title="Vendor login"
                text="Orders, items and earnings in one queue."
                nameLabel="Shop name" namePlaceholder="Shop name"
                cta="Open vendor page" go={go} />
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-head"><h2>How it works</h2></div>
          <ol className="steps-list">
            {steps.map(([title, text], i) => (
              <li className="step-row" key={title}>
                <span className="step-num">{i + 1}</span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section className="section faq-section">
          <div className="faq-layout">
            <div className="faq-intro">
              <h2>Common questions</h2>
              <p>Price, payment and joining as a shop.</p>
            </div>
            <div className="faq-list">
              {faqs.map(([q, a]) => (
                <details key={q}><summary>{q}</summary><p>{a}</p></details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer setView={setView} />
    </>
  );
}
