import { useEffect, useRef, useState } from 'react';
import ShareButton from './ShareButton.jsx';
import Logo from './Logo.jsx';

export default function Footer({ setView }) {
  const wordRef = useRef(null);
  const [revealed, setRevealed] = useState(false);

  // Big wordmark reveals once when the footer scrolls into view.
  // Reduced-motion / no IntersectionObserver: show it immediately.
  useEffect(() => {
    const el = wordRef.current;
    if (!el) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || !('IntersectionObserver' in window)) {
      setRevealed(true);
      return undefined;
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setRevealed(true);
        io.disconnect();
      }
    }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <footer className="site-footer">
      <div className="footer-top">
        <nav className="footer-col" aria-label="Explore">
          <h3 className="footer-heading">Explore</h3>
          <div className="footer-links">
            <button onClick={() => setView('order')}>New order</button>
            <button onClick={() => setView('shops')}>Shops & rates</button>
            <button onClick={() => setView('track')}>Track order</button>
            <button onClick={() => setView('groups')}>Group printing</button>
          </div>
        </nav>

        <div className="footer-col">
          <h3 className="footer-heading">For shops</h3>
          <p className="footer-col-text">Orders arrive with the file, page count and total already calculated.</p>
          <div className="footer-links">
            <button onClick={() => setView('desk')}>Shop Desk</button>
            <button onClick={() => setView('shops')}>Add your shop</button>
          </div>
        </div>

        <div className="footer-brand">
          <Logo className="footer-logo" onClick={() => setView('home')} />
          <p>From PDF to paper. Fast. Upload from your phone, collect from your campus shop with an OTP.</p>
          <div className="footer-actions">
            <button className="footer-print-link" onClick={() => setView('order')}>Print now <span aria-hidden="true">→</span></button>
            <ShareButton className="btn outline-dark footer-share" />
          </div>
          <p className="footer-tagline">From PDF to paper. Fast.</p>
        </div>

      </div>
      <div className="footer-divider" aria-hidden="true" />
      <div
        ref={wordRef}
        className={revealed ? 'footer-wordmark revealed' : 'footer-wordmark'}
        aria-label="InstPrint"
        role="img"
      >
        <span className="footer-wordmark-row" aria-hidden="true">
          {'InstPrint'.split('').map((letter, i) => (
            <span
              key={i}
              className="footer-letter"
              style={{ transitionDelay: `${i * 55}ms` }}
            >
              {letter}
            </span>
          ))}
          <span
            className="footer-wordmark-dot"
            style={{ transitionDelay: `${9 * 55}ms` }}
          />
        </span>
        <span className="footer-wordmark-rule" aria-hidden="true" />
      </div>
    </footer>
  );
}
