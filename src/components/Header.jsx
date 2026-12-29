const links = [
  ['home', 'Home'],
  ['order', 'New order'],
  ['shops', 'Shops'],
  ['track', 'Track'],
  ['groups', 'Groups'],
  ['desk', 'Shop Desk'],
];

export default function Header({ view, setView }) {
  return (
    <header className="site-header">
      <button className="logo" onClick={() => setView('home')}>
        <span className="logo-mark">IP</span>
        <span>
          InstPrint
          <small>Smart student printing</small>
        </span>
      </button>
      <nav>
        {links.map(([key, label]) => (
          <button
            key={key}
            className={view === key ? 'nav-link active' : 'nav-link'}
            onClick={() => setView(key)}
          >
            {label}
          </button>
        ))}
        <button className="btn primary" onClick={() => setView('order')}>Print now</button>
      </nav>
    </header>
  );
}
