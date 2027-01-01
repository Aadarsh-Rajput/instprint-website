import { useState } from 'react';
import { listItems } from '../services/store.js';
import { formatRupees } from '../utils/pricing.js';
import { handlePhonePaste, normalizeIndianMobile, PHONE_ERROR, sanitizePhoneInput } from '../utils/validate.js';
import { attemptLock, clearAttempts, lockoutMessage, maskPhone, recordFailedAttempt } from '../utils/security.js';

const TRACK_LOCK_KEY = 'instprint-track-attempts';

const flow = ['Placed', 'Accepted', 'Printing', 'Ready', 'Collected'];

export default function Track() {
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);

  const phoneError = phone !== '' && !normalizeIndianMobile(phone) ? PHONE_ERROR : '';

  async function track(event) {
    event.preventDefault();
    const mobile = normalizeIndianMobile(phone);
    if (!code.trim()) {
      setError('Enter your order code, for example IP-AB12CD34.');
      return;
    }
    if (!mobile) {
      setError(PHONE_ERROR);
      return;
    }
    const lock = attemptLock(TRACK_LOCK_KEY);
    if (lock.locked) {
      setError(lockoutMessage(lock.retryAfterMs));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const orders = await listItems('orders');
      const wanted = code.trim().toUpperCase();
      const found = orders.find(
        (o) => String(o.code || '').toUpperCase() === wanted
          && normalizeIndianMobile(o.phone) === mobile,
      );
      setOrder(found || null);
      setSearched(true);
      if (found) {
        clearAttempts(TRACK_LOCK_KEY);
        setError('');
      } else {
        const failed = recordFailedAttempt(TRACK_LOCK_KEY);
        setError(failed.locked
          ? lockoutMessage(failed.retryAfterMs)
          : 'No order found for that code and phone number. Check both and try again.');
      }
    } catch {
      setOrder(null);
      setError('Could not load orders right now. Please reload the page and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="section narrow">
      <h1>Track your order</h1>
      <form onSubmit={track} className="form track-form" noValidate>
        <label>
          Order code
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="IP-XXXXXXXX" maxLength="11"
            autoComplete="off"
            required
          />
          <span className="hint">
            Your order code looks like <strong>IP-AB12CD34</strong> — it was shown when you placed the order.
          </span>
        </label>
        <label>
          Phone number
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
            onPaste={(e) => handlePhonePaste(e, setPhone)}
            inputMode="numeric"
            autoComplete="tel-national" maxLength={10}
            placeholder="9876543210"
            aria-invalid={Boolean(phoneError)}
            required
          />
          <span className="hint">Use the same mobile number you gave while ordering.</span>
          {phoneError && <span className="field-error" role="alert">{phoneError}</span>}
        </label>
        <button className="btn primary track-btn" disabled={busy} aria-busy={busy}>{busy ? <span className="track-checking">Checking<span aria-hidden="true">…</span></span> : 'Track'}</button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>

      {!order && !searched && (
        <p className="muted">Enter your order code and phone number above to see the live status.</p>
      )}

      {order && (
        <div className="card">
          <h3>{order.fileName || 'Your document'}</h3>
          <p>
            {order.shopName} · {order.pages} pages · {order.copies} copies · {formatRupees(order.total)} · Phone {maskPhone(order.phone)}
          </p>
          <ol className="status-flow">
            {flow.map((step) => (
              <li key={step} className={flow.indexOf(step) <= flow.indexOf(order.status) ? 'done' : ''}>
                {step}
              </li>
            ))}
          </ol>
          {order.status === 'Ready' && <p><strong>Ready for pickup.</strong> Show your OTP at the shop.</p>}
        </div>
      )}
    </main>
  );
}
