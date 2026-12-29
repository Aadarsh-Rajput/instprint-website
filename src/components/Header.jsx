import { useEffect, useState } from 'react';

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
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function go(key) {
    setOpen(false);
    setView(key);
  }

  return (
    <header className={scrolled ? 'site-header scrolled' : 'site-header'}>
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
        <span className={open ? 'burger open' : 'burger'} aria-hidden="true">
          <span /><span /><span />
        </span>
      </button>
      <div className={open ? 'nav-backdrop show' : 'nav-backdrop'} onClick={() => setOpen(false)} aria-hidden="true" />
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
