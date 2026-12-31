// Paper-stack loading indicator: warm-white pages fan/stack in sequence with
// gold print lines, matching the InstPrint warm-black + deep-gold brand.
// Pure CSS transform/opacity animation (see .paper-loading in styles.css);
// no spinner, no library. Reduced-motion users get a static stack + label.
export default function Loading({ label = 'Loading…', compact = false }) {
  return (
    <div
      className={`paper-loading${compact ? ' compact' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className="paper-stack" aria-hidden="true">
        <span className="paper-sheet sheet-1"><i /><i /><i /></span>
        <span className="paper-sheet sheet-2"><i /><i /><i /></span>
        <span className="paper-sheet sheet-3"><i /><i /><i /></span>
        <span className="paper-sheet sheet-4"><i /><i /><i /></span>
      </span>
      <span className="paper-loading-label">{label}</span>
      <span className="paper-loading-dots" aria-hidden="true"><i /><i /><i /></span>
    </div>
  );
}
