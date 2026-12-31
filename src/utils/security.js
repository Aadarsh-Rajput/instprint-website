// Client-side hardening helpers.
//
// Important: these raise the bar for casual misuse, but browser code can
// never be the real security boundary. Real launch security needs Firebase
// Auth + private Firestore rules + App Check (see SECURITY.md).

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MS = 5 * 60 * 1000;
export const DESK_SESSION_MS = 30 * 60 * 1000;

const textEncoder = new TextEncoder();

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomHex(byteLength = 16) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

// Store only a salted SHA-256 hash of a new shop PIN — never the PIN itself.
// A 4-digit PIN has little entropy, so this mainly prevents casual reading
// of the database/local storage; Auth is still required for real security.
export async function hashPin(pin) {
  const pinSalt = randomHex(16);
  const pinHash = await sha256Hex(`${pinSalt}:${String(pin)}`);
  return { pinHash, pinSalt };
}

export async function verifyShopPin(shop, pin) {
  if (!shop || !/^\d{4}$/.test(String(pin))) return false;
  if (shop.pinHash && shop.pinSalt) {
    const candidate = await sha256Hex(`${shop.pinSalt}:${String(pin)}`);
    return candidate === shop.pinHash;
  }
  // Backward compatibility for shops created before PIN hashing.
  return typeof shop.pin === 'string' && shop.pin === String(pin);
}

function defaultStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function readAttempts(key, storage) {
  try {
    const parsed = JSON.parse(storage?.getItem(key) || 'null');
    if (parsed && Number.isFinite(parsed.count) && Number.isFinite(parsed.lockedUntil)) {
      return parsed;
    }
  } catch { /* ignore corrupt local state */ }
  return { count: 0, lockedUntil: 0 };
}

export function attemptLock(key, storage = defaultStorage(), now = Date.now()) {
  if (!storage) return { locked: false, retryAfterMs: 0, attemptsLeft: MAX_FAILED_ATTEMPTS };
  const state = readAttempts(key, storage);
  const retryAfterMs = Math.max(0, state.lockedUntil - now);
  return {
    locked: retryAfterMs > 0,
    retryAfterMs,
    attemptsLeft: Math.max(0, MAX_FAILED_ATTEMPTS - state.count),
  };
}

export function recordFailedAttempt(key, storage = defaultStorage(), now = Date.now()) {
  if (!storage) return { locked: false, retryAfterMs: 0, attemptsLeft: MAX_FAILED_ATTEMPTS };
  const previous = readAttempts(key, storage);
  const baseCount = previous.lockedUntil > now ? previous.count : (previous.lockedUntil ? 0 : previous.count);
  const count = baseCount + 1;
  const lockedUntil = count >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MS : 0;
  try { storage.setItem(key, JSON.stringify({ count, lockedUntil })); } catch { /* ignore */ }
  return {
    locked: lockedUntil > now,
    retryAfterMs: Math.max(0, lockedUntil - now),
    attemptsLeft: Math.max(0, MAX_FAILED_ATTEMPTS - count),
  };
}

export function clearAttempts(key, storage = defaultStorage()) {
  try { storage?.removeItem(key); } catch { /* ignore */ }
}

export function lockoutMessage(retryAfterMs) {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60000));
  return `Too many wrong tries. Wait ${minutes} minute${minutes === 1 ? '' : 's'} and try again.`;
}

export function maskPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);
  if (digits.length !== 10) return '';
  return `${digits.slice(0, 2)}••••••${digits.slice(-2)}`;
}

const ALLOWED_FILES = {
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  png: ['image/png'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
};

export function sanitizeFileName(name) {
  const cleaned = String(name || 'document')
    .replace(/[\\/\0-\x1f\x7f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  return cleaned || 'document';
}

export function validateUploadFile(file, maxBytes = 25 * 1024 * 1024) {
  if (!file) return { ok: false, error: 'Add your PDF, Word file or photo.' };
  const safeName = sanitizeFileName(file.name);
  const parts = safeName.toLowerCase().split('.');
  const extension = parts.length > 1 ? parts.at(-1) : '';
  const allowedMimes = ALLOWED_FILES[extension];
  if (!allowedMimes) {
    return { ok: false, error: 'Only PDF, DOC, DOCX, PNG or JPG files are allowed.' };
  }
  // Some browsers report an empty type for DOC files; the extension check
  // above still applies. A present-but-wrong type is rejected, which stops
  // HTML/SVG/executables renamed to a document extension in most cases.
  if (file.type && !allowedMimes.includes(file.type)) {
    return { ok: false, error: 'That file type does not match its name. Please choose a real PDF, Word file or photo.' };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, error: 'That file looks empty. Please choose it again.' };
  }
  if (file.size > maxBytes) {
    return { ok: false, error: 'That file is larger than 25 MB. Please compress it or split it, then try again.' };
  }
  return { ok: true, safeName, extension, isPdf: extension === 'pdf', isImage: ['png', 'jpg', 'jpeg'].includes(extension) };
}

const SAFE_DATA_URL = /^data:(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/png|image\/jpeg);base64,[A-Za-z0-9+/=]+$/;

export function isSafeDownloadUrl(url) {
  if (!url || typeof url !== 'string') return false;
  if (SAFE_DATA_URL.test(url)) return true;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}
