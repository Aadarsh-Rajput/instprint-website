import { useEffect, useState } from 'react';

// Desktop nav: the gold "Print now" CTA is the single order action, so
// there is no duplicate "New order" link beside it.
const links = [
  ['home', 'Home'],
  ['shops', 'Shops'],
  ['track', 'Track'],
  ['groups', 'Groups'],
  ['desk', 'Shop Desk'],
];

// Consistent SVG line icons for the mobile bottom navigation.
const icons = {
  home: <path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5" />,
  order: <path d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />,
  track: <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>,
  shops: <path d="M4 10v10h16V10M3 6l1.5-2h15L21 6c0 2-1.6 3.5-3.5 3.5S14 8 14 6c0 2-1.6 3.5-3.5 3.5S7 8 7 6c0 2-1.6 3.5-3.5 3.5S3 8 3 6Z" />,
  groups: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 15.4c1.6.7 2.7 2.2 3.1 4.6" /></>,
};
const bottomLinks = [
  ['home', 'Home'],
  ['order', 'Order'],
  ['track', 'Track'],
  ['shops', 'Shops'],
  ['groups', 'Groups'],
];

export default function Header({ view, setView }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let ticking = false;
    let current = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const next = window.scrollY > 8;
        if (next !== current) { current = next; setScrolled(next); }
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header className={scrolled ? 'site-header scrolled' : 'site-header'}>
        <button className="logo" onClick={() => setView('home')} aria-label="InstPrint home">
          <span className="logo-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path className="logo-paper-in" d="M6 9V3h12v6" />
              <rect x="3" y="9" width="18" height="8" rx="2" />
              <circle className="logo-status" cx="18" cy="12" r="1" fill="#d9a441" stroke="none" />
              <g className="logo-paper-out">
                <path d="M6 14h12v7H6z" fill="var(--brand)" />
                <path className="logo-paper-line" d="M9 17.5h6M9 20h4" stroke="#d9a441" strokeWidth="1.4" />
              </g>
            </svg>
          </span>
          <span>InstPrint<small>Campus printing</small></span>
        </button>
        <button
          className={view === 'desk' ? 'desk-link active' : 'desk-link'}
          onClick={() => setView('desk')}
        >
          Shop Desk
        </button>
        <nav className="site-nav" aria-label="Main">
          {links.map(([key, label]) => (
            <button
              key={key}
              className={view === key ? 'nav-link active' : 'nav-link'}
              onClick={() => setView(key)}
            >
              {label}
            </button>
          ))}
          <button className="btn primary nav-cta" onClick={() => setView('order')}>Print now</button>
        </nav>
      </header>

      <nav className="bottom-nav" aria-label="App">
        {bottomLinks.map(([key, label]) => (
          <button
            key={key}
            className={view === key ? 'bottom-link active' : 'bottom-link'}
            onClick={() => setView(key)}
            aria-current={view === key ? 'page' : undefined}
          >
            <span className="bottom-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {icons[key]}
              </svg>
            </span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
