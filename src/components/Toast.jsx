import { useEffect, useRef, useState } from 'react';

// Tiny toast system, no library: any component calls showToast('...') and
// the single ToastHost mounted in App.jsx slides a premium warm-black/gold
// pill up above the mobile bottom nav, then auto-dismisses it.
export function showToast(message) {
  window.dispatchEvent(new CustomEvent('instprint-toast', { detail: message }));
}

export default function ToastHost() {
  const [toast, setToast] = useState(null); // { id, message, leaving }
  const timers = useRef([]);

  useEffect(() => {
    const onToast = (event) => {
      timers.current.forEach(clearTimeout);
      const id = Date.now();
      setToast({ id, message: String(event.detail || ''), leaving: false });
      timers.current = [
        setTimeout(() => setToast((t) => (t && t.id === id ? { ...t, leaving: true } : t)), 2500),
        setTimeout(() => setToast((t) => (t && t.id === id ? null : t)), 2820),
      ];
    };
    window.addEventListener('instprint-toast', onToast);
    return () => {
      window.removeEventListener('instprint-toast', onToast);
      timers.current.forEach(clearTimeout);
    };
  }, []);

  if (!toast) return null;
  return (
    <div
      key={toast.id}
      className={`toast${toast.leaving ? ' leaving' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className="toast-tick" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle className="toast-tick-ring" cx="12" cy="12" r="9" />
          <path className="toast-tick-mark" d="m8 12.5 2.6 2.6L16 9.5" />
        </svg>
      </span>
      <span>{toast.message}</span>
    </div>
  );
}
