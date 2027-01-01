import { useEffect, useState } from 'react';
import Logo from './Logo.jsx';

// Desktop nav: the gold "Print now" CTA is the single order action, so
// there is no duplicate "New order" link beside it.
const links = [
  ['home', 'Home'],
  ['shops', 'Shops'],
  ['track', 'Track'],
  ['groups', 'Groups'],
  ['desk', 'Shop Desk'],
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
        <Logo className="logo" onClick={() => setView('home')} />
        <button
          className={view === 'desk' ? 'desk-link active' : 'desk-link'}
          aria-current={view === 'desk' ? 'page' : undefined}
          onClick={() => setView('desk')}
        >
          Shop Desk
        </button>
        <nav className="site-nav" aria-label="Main">
          {links.map(([key, label]) => (
            <button
              key={key}
              className={view === key ? 'nav-link active' : 'nav-link'}
              aria-current={view === key ? 'page' : undefined}
              onClick={() => setView(key)}
            >
              {label}
            </button>
          ))}
          <button className={view === 'order' ? 'btn primary nav-cta active' : 'btn primary nav-cta'} aria-current={view === 'order' ? 'page' : undefined} onClick={() => setView('order')}>Print now</button>
        </nav>
      </header>

    </>
  );
}
