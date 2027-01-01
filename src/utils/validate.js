// Shared input validation helpers.

// Accepts an Indian mobile number: 10 digits starting 6-9, optionally
// prefixed with +91, 91, or 0. Spaces and hyphens are ignored.
// Returns the normalised 10-digit number, or '' when invalid.
export function normalizeIndianMobile(value) {
  if (value == null) return '';
  let digits = String(value).replace(/[\s()-]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (/^91\d{10}$/.test(digits)) digits = digits.slice(2);
  else if (/^0\d{10}$/.test(digits)) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : '';
}

export const isValidIndianMobile = (value) => normalizeIndianMobile(value) !== '';

export const PHONE_ERROR =
  'Enter a valid 10-digit mobile number (for example 98765 43210, or +91 98765 43210).';

// Phone field input: digits only, hard cap 10. A pasted +91/91/0 prefix
// is dropped so the real 10-digit number survives the cap.
export function sanitizePhoneInput(value) {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length > 10 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function handlePhonePaste(event, setValue) {
  event.preventDefault();
  setValue(sanitizePhoneInput(event.clipboardData?.getData('text') ?? ''));
}

// Free-text fields: strip control chars, collapse space, cap length.
export const sanitizeText=(v,max=60)=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);

// Email login: trim + lowercase, strict-enough format check. The real
// proof is the sign-in link arriving in that inbox (Firebase Auth).
export function normalizeEmail(value) {
  const email = String(value ?? '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254 ? email : '';
}
export const EMAIL_ERROR = 'Enter a correct email ID, for example name@gmail.com.';
