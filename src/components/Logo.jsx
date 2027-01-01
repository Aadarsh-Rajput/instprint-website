// One shared logo for header + footer, laptop + mobile, so the mark,
// colours and proportions never drift apart. Gold tile (the laptop footer
// style) with dark printer linework and a white printed sheet.
export default function Logo({ className = 'logo', onClick }) {
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag className={className} onClick={onClick} aria-label={onClick ? 'InstPrint home' : undefined}>
      <span className="logo-mark" aria-hidden="true">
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
      <span className="logo-name">
        <span className="logo-title">InstPrint</span>
        <small>Campus printing</small>
      </span>
    </Tag>
  );
}
