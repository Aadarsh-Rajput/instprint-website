import { backendMode } from '../services/store.js';
import ShareButton from './ShareButton.jsx';

export default function Footer({ setView }) {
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
    </footer>
  );
}
