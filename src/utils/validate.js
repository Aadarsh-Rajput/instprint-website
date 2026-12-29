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
