// Shared app-surface UI: Lucide-style inline icons (ISC paths, no dependency),
// bottom navigation, status pill, stepper. Motion is CSS-only.
import { useEffect, useRef, useState } from 'react';
import Logo from './Logo.jsx';
import { EMAIL_ERROR, normalizeEmail } from '../utils/validate.js';
import { resendWaitMs, sendEmailOtp, verifyEmailOtp } from '../services/auth.js';
import { startGuestSession } from '../services/session.js';

const PATHS = {
  home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1Z" /></>,
  printer: <><path d="M6 9V3h12v6" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" rx="1" /></>,
  receipt: <><path d="M5 3h14v18l-2-1.5L15 21l-2-1.5L11 21l-2-1.5L7 21l-2-1.5Z" /><path d="M8.5 8h7M8.5 12h7" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></>,
  // Lucide: list-checks, package, wallet, store
  queue: <><path d="m3 17 2 2 4-4" /><path d="m3 7 2 2 4-4" /><path d="M13 6h8M13 12h8M13 18h8" /></>,
  items: <><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></>,
  money: <><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16v-5" /><path d="M18 12a2 2 0 0 0 0 4h4v-4Z" /></>,
  shop: <><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" /><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" /><path d="M2 7h20" /><path d="M22 7v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  upload: <><path d="M12 16V4m0 0 4 4m-4-4L8 8" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  arrow: <path d="M4 12h15m0 0-6-6m6 6-6 6" />,
  key: <><circle cx="8" cy="15" r="4.5" /><path d="m11.2 11.8 8.3-8.3M17 6l2.5 2.5M14.5 8.5 17 11" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  pin: <><path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11Z" /><circle cx="12" cy="10" r="2.6" /></>,
  file: <><path d="M6 2h8l4 4v16H6z" /><path d="M14 2v4h4" /></>,
  download: <><path d="M12 4v11m0 0 4-4m-4 4-4-4" /><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></>,
  trash: <><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></>,
};

export function Icon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

export function AppBar({ title, sub, action }) {
  return (
    <header className="appbar">
      <Logo className="logo appbar-logo" />
      <div className="appbar-titles">
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </div>
      {action}
    </header>
  );
}

export function DesktopNav({ tabs, active, onSelect, badges = {} }) {
  return (
    <nav className="desktop-nav" aria-label="App sections">
      {tabs.map(([id, label, icon]) => (
        <button key={id} type="button" aria-current={active === id ? 'page' : undefined}
          className={active === id ? 'desktop-tab active' : 'desktop-tab'}
          onClick={() => onSelect(id)}>
          <Icon name={icon} size={18} />
          <span>{label}</span>
          {badges[id] > 0 && <span className="desktop-badge">{badges[id]}</span>}
        </button>
      ))}
    </nav>
  );
}

export function BottomNav({ tabs, active, onSelect, badges = {} }) {
  return (
    <nav className="bottom-nav" aria-label="App">
      {tabs.map(([id, label, icon]) => (
        <button key={id} type="button" aria-current={active === id ? 'page' : undefined}
          className={active === id ? 'bottom-tab active' : 'bottom-tab'}
          onClick={() => onSelect(id)}>
          <span className="bottom-tab-icon">
            <Icon name={icon} size={21} />
            {badges[id] > 0 && <span className="bottom-badge">{badges[id]}</span>}
          </span>
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

export function StatusPill({ status }) {
  const tone = { Placed: 'new', Accepted: 'mid', Printing: 'mid', Ready: 'ready', Collected: 'done', Cancelled: 'cancelled' }[status] || 'mid';
  const label = { Placed: 'New', Accepted: 'Accepted', Printing: 'Printing', Ready: 'Ready', Collected: 'Collected', Cancelled: 'Cancelled' }[status] || status;
  return <span className={`status-pill ${tone}`}>{label}</span>;
}

// Proper switch (Material/iOS pattern): track + thumb, label beside it.
export function Switch({ checked, onChange, label, ariaLabel }) {
  return (
    <button type="button" role="switch" aria-checked={checked}
      aria-label={ariaLabel || label}
      className={checked ? 'switch-row on' : 'switch-row'}
      onClick={() => onChange(!checked)}>
      {label && <span className="switch-label">{label}</span>}
      <span className="switch-track" aria-hidden="true"><span className="switch-thumb" /></span>
    </button>
  );
}

export function Stepper({ label, value, min, max, onChange }) {
  const set = (v) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div className="field-row">
      <span className="field-label">{label}</span>
      <div className="stepper">
        <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => set(value - 1)}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => set(value + 1)}>+</button>
      </div>
    </div>
  );
}

export function Segmented({ label, value, options, onChange }) {
  return (
    <div className="field-block">
      <span className="field-label">{label}</span>
      <div className="segmented" data-count={options.length} role="group" aria-label={label}>
        {options.map(([val, text]) => (
          <button key={val} type="button" aria-pressed={value === val}
            className={value === val ? 'seg-option selected' : 'seg-option'} onClick={() => onChange(val)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

export function EmptyNote({ title, text }) {
  return (
    <div className="empty-note">
      <strong>{title}</strong>
      {text && <p>{text}</p>}
    </div>
  );
}

// Email-only login: Clerk free 6-digit email OTP. No phone/password.
export function EmailLoginForm({ role, nameLabel, namePlaceholder, onGuest, onLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otpSlots, setOtpSlots] = useState(['','','','','','']);
  const otp = otpSlots.join('');
  const otpRefs = useRef([]);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const [error, setError] = useState('');
  const [wait, setWait] = useState(() => resendWaitMs());
  const valid = Boolean(normalizeEmail(email));
  useEffect(() => {
    if (wait <= 0) return undefined;
    const id = setInterval(() => setWait(resendWaitMs()), 1000);
    return () => clearInterval(id);
  }, [wait]);
  async function send() {
    if (!valid || busy || wait > 0) return;
    setBusy(true); setError('');
    try { const clean = await sendEmailOtp({ email, role, name }); setSentTo(clean); setOtpSlots(['','','','','','']); setTimeout(() => otpRefs.current[0]?.focus(), 50); setWait(resendWaitMs()); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function verify() {
    if (otp.length !== 6 || busy) return;
    setBusy(true); setError('');
    try { await verifyEmailOtp(otp); (onLogin || onGuest)?.(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return (
    <div className="email-login-form">
      <label className="login-field"><span>{nameLabel}</span>
        <input autoComplete={role === 'student' ? 'name' : 'organization'} maxLength={60}
          placeholder={namePlaceholder} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="login-field"><span>Email ID</span>
        <input type="email" inputMode="email" autoComplete="email" maxLength={254}
          placeholder="name@gmail.com" aria-label={`${role} email ID`} value={email}
          aria-invalid={email !== '' && !valid}
          onChange={(e) => { setEmail(e.target.value); setError(''); if (sentTo && normalizeEmail(e.target.value) !== sentTo) { setSentTo(''); setOtpSlots(['','','','','','']); } }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !sentTo) send(); }} />
      </label>
      {email !== '' && !valid && <p className="field-error" role="alert">{EMAIL_ERROR}</p>}
      {sentTo && <>
        <p className="login-sent" role="status">OTP sent to <strong>{sentTo}</strong></p>
        <div className="otp-boxes" role="group" aria-label="6 digit OTP">
          {otpSlots.map((digit, i) => (
            <input key={i} ref={(el) => { otpRefs.current[i] = el; }} className="otp-box"
              inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={`OTP digit ${i + 1}`} maxLength={6} value={digit}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                setError('');
                if (digits.length > 1) {
                  const next = ['','','','','',''];
                  digits.slice(0, 6).split('').forEach((d, j) => { next[j] = d; });
                  setOtpSlots(next);
                  otpRefs.current[Math.min(digits.length, 5)]?.focus();
                  return;
                }
                const next = [...otpSlots]; next[i] = digits; setOtpSlots(next);
                if (digits && i < 5) otpRefs.current[i + 1]?.focus();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !otpSlots[i] && i > 0) otpRefs.current[i - 1]?.focus();
                if (e.key === 'ArrowLeft' && i > 0) otpRefs.current[i - 1]?.focus();
                if (e.key === 'ArrowRight' && i < 5) otpRefs.current[i + 1]?.focus();
                if (e.key === 'Enter') verify();
              }}
              onPaste={(e) => {
                e.preventDefault();
                const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                const next = ['','','','','',''];
                digits.split('').forEach((d, j) => { next[j] = d; });
                setOtpSlots(next);
                otpRefs.current[Math.min(digits.length, 5)]?.focus();
              }} />
          ))}
        </div>
      </>}
      {/* Clerk bot sign-up protection (Turnstile) renders here in custom flow */}
      <div id="clerk-captcha" />
      {error && <p className="field-error" role="alert">{error}</p>}
      {sentTo
        ? <button type="button" className="btn glass-white big block" disabled={otp.length!==6 || busy} onClick={verify}>{busy ? 'Checking…' : 'Verify OTP'}</button>
        : <button type="button" className="btn glass-white big block" disabled={!valid || busy || wait > 0} onClick={send}>{busy ? 'Sending…' : wait > 0 ? `Wait ${Math.ceil(wait / 1000)}s` : 'Send OTP'}</button>}
      {sentTo && <button type="button" className="text-btn login-skip" disabled={wait>0 || busy} onClick={send}>{wait>0 ? `Resend OTP in ${Math.ceil(wait/1000)}s` : 'Resend OTP'}</button>}
      <button type="button" className="text-btn login-skip" onClick={() => { startGuestSession(role, name); onGuest?.(); }}>
        Continue without login (showing only)
      </button>
    </div>
  );
}

export function LoginScreen({ role, title, text, go, onLogin }) {
  return (
    <main className="login-screen">
      <div className="login-card">
        <Logo className="logo login-logo" onClick={() => go('#/')} />
        <h1>{title}</h1>
        <p>{text}</p>
        <EmailLoginForm role={role}
          nameLabel={role === 'student' ? 'Your name' : 'Shop name'}
          namePlaceholder={role === 'student' ? 'Your name' : 'Shop name'}
          onGuest={onLogin} onLogin={onLogin} />
        <button type="button" className="text-btn muted-btn" onClick={() => go(role === 'student' ? '#/partner' : '#/app')}>
          {role === 'student' ? 'Vendor login' : 'Student login'}
        </button>
      </div>
    </main>
  );
}
