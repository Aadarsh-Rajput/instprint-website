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

  return (
    <footer className="site-footer">
      <div>
        <strong>InstPrint</strong>
        <p>Upload your PDF from your phone, collect the printout from your campus shop with an OTP.</p>
        <ShareButton className="btn outline-dark footer-share" />
      </div>
      <div className="footer-links">
        <button onClick={() => setView('order')}>New print order</button>
        <button onClick={() => setView('shops')}>Print shops and rates</button>
        <button onClick={() => setView('track')}>Track your order</button>
        <button onClick={() => setView('groups')}>Group printing</button>
        <button onClick={() => setView('desk')}>Shop Desk for owners</button>
      </div>
      <p className="footer-note">
        {backendMode === 'firebase'
          ? 'Connected to Firebase — orders and shops are shared live.'
          : 'Preview on this device: shops and orders are saved only in this browser until live sync is connected.'}
      </p>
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
