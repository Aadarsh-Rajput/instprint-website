import { backendMode } from '../services/store.js';

export default function Footer({ setView }) {
  return (
    <footer className="site-footer">
      <div>
        <strong>InstPrint</strong>
        <p>Upload from your phone, collect from the campus shop without standing in the queue.</p>
      </div>
      <div className="footer-links">
        <button onClick={() => setView('order')}>New order</button>
        <button onClick={() => setView('shops')}>Print shops</button>
        <button onClick={() => setView('track')}>Track order</button>
        <button onClick={() => setView('groups')}>Group printing</button>
      </div>
      <p className="footer-note">
        {backendMode === 'firebase'
          ? 'Connected to Firebase — orders and shops are shared live.'
          : 'Local mode: Firebase is not configured yet, so shops and orders are saved only in this browser.'}
      </p>
    </footer>
  );
}
