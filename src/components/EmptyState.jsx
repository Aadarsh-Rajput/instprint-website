import { useEffect, useRef, useState } from 'react';

// Animated empty state: a small warm-black/gold paper-and-printer scene
// instead of plain muted text, so "nothing here yet" still feels like
// InstPrint. Pure CSS transform/opacity loop; pauses offscreen via
// IntersectionObserver and is static for reduced-motion users.
const scenes = {
  shop: (
    <>
      <path d="M14 34h52l-4-14H18z" fill="#1c1917" />
      <path d="M18 20h44M24 34v22h32V34" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinejoin="round" />
      <rect className="empty-page" x="31" y="40" width="18" height="13" rx="2" fill="#ffffff" stroke="#d9a441" strokeWidth="2" />
      <path d="M35 45h10M35 49h7" stroke="#d9a441" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  group: (
    <>
      <circle cx="28" cy="26" r="8" fill="#1c1917" />
      <circle cx="52" cy="26" r="8" fill="#d9a441" />
      <path d="M14 54c2-9 7-13 14-13s12 4 14 13M38 54c2-9 7-13 14-13s12 4 14 13" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
      <rect className="empty-page" x="33" y="6" width="14" height="17" rx="2" fill="#ffffff" stroke="#d9a441" strokeWidth="2" />
      <path d="M37 12h6M37 16h4" stroke="#d9a441" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  orders: (
    <>
      <rect x="16" y="26" width="48" height="16" rx="5" fill="#1c1917" />
      <circle className="empty-dot" cx="57" cy="32" r="2.4" fill="#d9a441" />
      <g className="empty-sheet">
        <rect x="25" y="38" width="30" height="20" rx="2" fill="#ffffff" stroke="#d9a441" strokeWidth="2" />
        <path d="M30 45h20M30 50h13" stroke="#d9a441" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path d="M28 26V12h24v14" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
};

export default function EmptyState({ variant = 'orders', children }) {
  const ref = useRef(null);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`empty-state${active ? '' : ' anim-paused'}`}>
      <span className="empty-visual" aria-hidden="true">
        <svg viewBox="0 0 80 64">{scenes[variant] || scenes.orders}</svg>
        <span className="empty-dots"><i /><i /><i /></span>
      </span>
      <p className="muted">{children}</p>
    </div>
  );
}
