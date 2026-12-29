import { useState } from 'react';

const links = [
  ['home', 'Home'],
  ['order', 'New order'],
  ['shops', 'Shops'],
  ['track', 'Track'],
  ['groups', 'Groups'],
  ['desk', 'Shop Desk'],
];

export default function Header({ view, setView }) {
  const [open, setOpen] = useState(false);

  function go(key) {
    setOpen(false);
    setView(key);
  }

  return (
    <header className="site-header">
      <button className="logo" onClick={() => go('home')} aria-label="InstPrint home">
        <span className="logo-mark">IP</span>
        <span>
          InstPrint
          <small>Campus printing service</small>
        </span>
      </button>
      <button
        className="menu-btn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close menu' : 'Open menu'}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open
            ? <path d="M5 5l14 14M19 5L5 19" />
            : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <nav className={open ? 'site-nav open' : 'site-nav'} aria-label="Main">
        {links.map(([key, label]) => (
          <button
            key={key}
            className={view === key ? 'nav-link active' : 'nav-link'}
            onClick={() => go(key)}
          >
            {label}
          </button>
        ))}
        <button className="btn primary nav-cta" onClick={() => go('order')}>Print now</button>
      </nav>
    </header>
  );
}
