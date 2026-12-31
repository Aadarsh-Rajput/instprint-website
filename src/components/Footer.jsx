import { useEffect, useRef, useState } from 'react';
import { backendMode } from '../services/store.js';
import ShareButton from './ShareButton.jsx';

const WORD = 'InstPrint';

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
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const live = backendMode === 'firebase';

  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <button className="footer-logo" onClick={() => setView('home')} aria-label="InstPrint home">
            <span className="logo-mark footer-logo-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path className="logo-paper-in" d="M6 9V3h12v6" />
                <rect x="3" y="9" width="18" height="8" rx="2" />
                <circle className="logo-status" cx="18" cy="12" r="1" fill="#1c1917" stroke="none" />
                <g className="logo-paper-out">
                  <path d="M6 14h12v7H6z" fill="#fafaf9" />
                  <path className="logo-paper-line" d="M9 17.5h6M9 20h4" stroke="#a16207" strokeWidth="1.4" />
                </g>
              </svg>
            </span>
            <span className="footer-logo-name">InstPrint<small>Campus printing</small></span>
          </button>
          <p>Upload your PDF from your phone, collect the printout from your campus shop with an OTP.</p>
          <ShareButton className="btn outline-dark footer-share" />
        </div>

        <nav className="footer-col" aria-label="Explore">
          <h3 className="footer-heading">Explore</h3>
          <div className="footer-links">
            <button onClick={() => setView('order')}>New print order</button>
            <button onClick={() => setView('shops')}>Print shops and rates</button>
            <button onClick={() => setView('track')}>Track your order</button>
            <button onClick={() => setView('groups')}>Group printing</button>
          </div>
        </nav>

        <div className="footer-col">
          <h3 className="footer-heading">For shops</h3>
          <p className="footer-col-text">Orders arrive with the file, page count and total already calculated.</p>
          <div className="footer-links">
            <button onClick={() => setView('desk')}>Shop Desk for owners</button>
            <button onClick={() => setView('shops')}>Add your shop</button>
          </div>
          <button className="btn primary footer-print-btn" onClick={() => setView('order')}>Print now</button>
        </div>

        <div className={live ? 'footer-status is-live' : 'footer-status'}>
          <span className="footer-status-dot" aria-hidden="true" />
          <p className="footer-note">
            {live
              ? 'Connected to Firebase — orders and shops are shared live.'
              : 'Preview on this device: shops and orders are saved only in this browser until live sync is connected.'}
          </p>
        </div>
      </div>
      <div className="footer-divider" aria-hidden="true" />
      <div
        ref={wordRef}
        className={revealed ? 'footer-wordmark revealed' : 'footer-wordmark'}
        aria-label="InstPrint"
        role="img"
      >
        <span aria-hidden="true">
          {WORD.split('').map((letter, i) => (
            <span key={i} className="footer-letter" style={{ transitionDelay: `${i * 55}ms` }}>
              {letter}
            </span>
          ))}
          <span className="footer-wordmark-dot" />
        </span>
      </div>
    </footer>
  );
}
