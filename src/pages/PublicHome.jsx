// Public surface: promise + two doors. No calculator, upload, cart or
// tracking here — ordering lives only inside the student app.
import Logo from '../components/Logo.jsx';
import { Icon } from '../components/app-ui.jsx';
import { setSession } from '../services/demo.js';

const STEPS = [
  ['upload', 'Upload', 'PDF from your phone'],
  ['printer', 'Shop prints', 'Exact price first'],
  ['clock', 'Track', 'Ready notification'],
  ['key', 'Collect', 'Show your OTP'],
];

const FAQ = [
  ['When do I pay?', 'At the shop, when you collect. Total is shown before you order.'],
  ['How do I collect?', 'When status shows Ready, tell the shop your 6-digit OTP.'],
  ['I run a print shop.', 'Open the vendor door, set your rates and items, receive orders in one queue.'],
];

export default function PublicHome({ go }) {
  const enter = (role, hash) => { setSession(role); go(hash); };
  return (
    <div className="public">
      <header className="public-bar">
        <Logo />
        <nav aria-label="Public">
          <a href="#how">How it works</a>
          <button type="button" className="text-btn" onClick={() => enter('vendor', '#/partner')}>For shops</button>
          <button type="button" className="btn btn-gold btn-sm" onClick={() => enter('student', '#/app')}>Print</button>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Campus printing, without the queue</p>
          <h1>From PDF to<br />paper. <em>Fast.</em></h1>
          <p className="hero-sub">Upload from your phone. See the exact price. Collect with an OTP.</p>
          <div className="door-row">
            <button type="button" className="door door-student" onClick={() => enter('student', '#/app')}>
              <span className="door-icon"><Icon name="printer" /></span>
              <strong>I am a student</strong>
              <small>Print &amp; collect</small>
              <span className="door-arrow"><Icon name="arrow" size={18} /></span>
            </button>
            <button type="button" className="door" onClick={() => enter('vendor', '#/partner')}>
              <span className="door-icon"><Icon name="shop" /></span>
              <strong>I run a shop</strong>
              <small>Receive orders</small>
              <span className="door-arrow"><Icon name="arrow" size={18} /></span>
            </button>
          </div>
          <p className="demo-note">Demo login — one tap, no OTP wait. Real phone login comes at launch.</p>
          <ul className="price-teaser" aria-label="Starting prices">
            <li>B/W <strong>₹2</strong>/page</li>
            <li>Colour <strong>₹10</strong>/page</li>
            <li>Binding <strong>₹40</strong></li>
            <li>Staple &amp; punching <strong>Free</strong></li>
          </ul>
        </div>

        <div className="ticket" aria-label="Example order">
          <div className="ticket-head"><span>InstPrint order</span><span className="ticket-tag">Example</span></div>
          <div className="ticket-file"><Icon name="file" size={20} /><div><strong>DBMS_Assignment.pdf</strong><small>12 pages · 3 colour</small></div></div>
          <dl>
            <div><dt>B/W pages 9 × ₹2</dt><dd>₹18</dd></div>
            <div><dt>Colour pages 3 × ₹10</dt><dd>₹30</dd></div>
            <div><dt>Ring file + Cello pen</dt><dd>₹90</dd></div>
            <div className="ticket-total"><dt>Total</dt><dd>₹138</dd></div>
          </dl>
          <div className="ticket-ready"><Icon name="check" size={18} /> Ready to collect <span>OTP <strong>482913</strong></span></div>
        </div>
      </section>

      <section className="public-section" id="how">
        <h2>How it works</h2>
        <ol className="steps-row">
          {STEPS.map(([icon, title, text], i) => (
            <li key={title}>
              <span className="step-num">{i + 1}</span>
              <span className="step-icon"><Icon name={icon} /></span>
              <strong>{title}</strong>
              <small>{text}</small>
            </li>
          ))}
        </ol>
      </section>

      <section className="public-section faq">
        <h2>Questions</h2>
        {FAQ.map(([q, a]) => (
          <details key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </section>

      <footer className="public-footer">
        <div>
          <strong>InstPrint.</strong>
          <p>From PDF to paper. Fast.</p>
        </div>
        <nav aria-label="Footer">
          <button type="button" onClick={() => enter('student', '#/app')}>Student app</button>
          <button type="button" onClick={() => enter('vendor', '#/partner')}>Vendor app</button>
          <a href="#how">How it works</a>
        </nav>
        <small>Demo build · Pay at pickup · Files stay with your shop order</small>
      </footer>
    </div>
  );
}
