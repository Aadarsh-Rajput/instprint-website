// Shared app-surface UI: Lucide-style inline icons (ISC paths, no dependency),
// bottom navigation, status pill, stepper. Motion is CSS-only.
import { useState } from 'react';
import Logo from './Logo.jsx';
import { handlePhonePaste, sanitizePhoneInput } from '../utils/validate.js';

const PATHS = {
  home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1Z" /></>,
  printer: <><path d="M6 9V3h12v6" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" rx="1" /></>,
  receipt: <><path d="M5 3h14v18l-2-1.5L15 21l-2-1.5L11 21l-2-1.5L7 21l-2-1.5Z" /><path d="M8.5 8h7M8.5 12h7" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></>,
  queue: <><path d="M4 6h16M4 12h16M4 18h10" /></>,
  items: <><path d="M4 7h16M4 7v13h16V7M9 7V4h6v3" /></>,
  money: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9.5h.01M18 14.5h.01" /></>,
  shop: <><path d="M4 10v10h16V10M3 6l1.5-3h15L21 6c0 2-1.6 3-3.5 3-1.4 0-2.6-.6-3.2-1.6C13.7 8.4 12.5 9 11 9S8 8.4 7.4 7.4C6.8 8.4 5.6 9 4.2 9 2.4 9 3 8 3 6Z" /></>,
  upload: <><path d="M12 16V4m0 0 4 4m-4-4L8 8" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  arrow: <path d="M4 12h15m0 0-6-6m6 6-6 6" />,
  key: <><circle cx="8" cy="15" r="4.5" /><path d="m11.2 11.8 8.3-8.3M17 6l2.5 2.5M14.5 8.5 17 11" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  pin: <><path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11Z" /><circle cx="12" cy="10" r="2.6" /></>,
  file: <><path d="M6 2h8l4 4v16H6z" /><path d="M14 2v4h4" /></>,
  download: <><path d="M12 4v11m0 0 4-4m-4 4-4-4" /><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" /></>,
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
  const tone = { Placed: 'new', Accepted: 'mid', Printing: 'mid', Ready: 'ready', Collected: 'done' }[status] || 'mid';
  const label = { Placed: 'New', Accepted: 'Accepted', Printing: 'Printing', Ready: 'Ready', Collected: 'Collected' }[status] || status;
  return <span className={`status-pill ${tone}`}>{label}</span>;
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
      <div className="segmented" role="group" aria-label={label}>
        {options.map(([val, text]) => (
          <button key={val} type="button" aria-pressed={value === val}
            className={value === val ? 'seg selected' : 'seg'} onClick={() => onChange(val)}>{text}</button>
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

// Phone login: enter number, Continue. One tap also continues for showing
// the product without typing. No extra words on mobile.
export function LoginScreen({ role, title, text, icon, onLogin, go }) {
  const [phone, setPhone] = useState('');
  const valid = phone.length === 10;
  return (
    <main className="login-screen">
      <div className="login-card">
        <Logo className="logo login-logo" onClick={() => go('#/')} />
        <h1>{title}</h1>
        <p>{text}</p>
        <label className="phone-field">
          <span>+91</span>
          <input inputMode="numeric" autoComplete="tel-national" maxLength={10}
            placeholder="Phone number" aria-label="Phone number" value={phone}
            onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))} onPaste={(e) => handlePhonePaste(e, setPhone)} />
        </label>
        <button type="button" className="btn primary big block" disabled={!valid}
          onClick={() => onLogin(phone)}>
          Continue
        </button>
        <button type="button" className="text-btn" onClick={() => onLogin('')}>
          Continue without number
        </button>
        <button type="button" className="text-btn muted-btn" onClick={() => go(role === 'student' ? '#/partner' : '#/app')}>
          {role === 'student' ? 'Vendor login' : 'Student login'}
        </button>
      </div>
    </main>
  );
}
