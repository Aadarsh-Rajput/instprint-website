import { useEffect, useRef, useState } from 'react';
import { showToast } from './Toast.jsx';

// Share InstPrint: native share sheet where available (most phones),
// otherwise copy the link to the clipboard with a short confirmation.
export default function ShareButton({ className = 'btn', label = 'Share InstPrint' }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const share = async () => {
    const url = window.location.origin + window.location.pathname;
    const data = {
      title: 'InstPrint — Campus Printing Service',
      text: 'Upload your assignment, see the exact print price, collect from your campus shop with an OTP.',
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        showToast('Thanks for sharing InstPrint');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return; // user closed the sheet
        // fall through to copy-link
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    showToast('Link copied — share it with your group');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  };

  return (
    <button type="button" className={className} onClick={share} aria-live="polite">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="6" cy="12" r="2.6" /><circle cx="17.5" cy="5.5" r="2.6" /><circle cx="17.5" cy="18.5" r="2.6" />
        <path d="m8.3 10.8 6.9-4M8.3 13.2l6.9 4" />
      </svg>
      {copied ? 'Link copied' : label}
    </button>
  );
}
