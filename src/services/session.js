// Session + shop state for the student / vendor surfaces.
//
// Login is Clerk free 6-digit email OTP. Role is local session
// state for now; server-set role claims + private rules are launch steps. Orders go through the existing store:
// Firebase when configured (shared across devices, hardened rules),
// localStorage otherwise (same browser). Vendor catalogue edits +
// stationery lines ride in localStorage because the current Firestore
// rules intentionally allowlist order/shop fields; they sync across tabs
// via the storage event.
import { listItems } from './store.js';
import { DEFAULT_RATES } from '../data/catalogue.js';

export const CAMPUS_SHOP = {
  id: 'campus-print-shop',
  name: 'Campus Print Shop',
  location: 'Near main gate · MIT ADT',
  phone: '',
  open: true,
  opensAt: 8,
  closesAt: 20,
  rates: { ...DEFAULT_RATES },
};

export const STUDENT = { name: 'Aadarsh Rajput', email: '', phone: '9876543210' }; // phone kept only as order-contact placeholder for current Firestore rules

const SESSION_KEY = 'instprint-session-v1';
const SHOP_KEY = 'instprint-shop-v1';
const EXTRAS_KEY = 'instprint-order-extras-v1';
const CANCELLED_KEY = 'instprint-cancelled-orders-v1';

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota: keep working in-memory */ }
  window.dispatchEvent(new Event('instprint-session-change'));
};

export const getSession = () => {
  const s = read(SESSION_KEY, null);
  if (!s || !['student', 'vendor'].includes(s.role)) return null;
  return { role: s.role, email: typeof s.email === 'string' ? s.email : '',
    name: typeof s.name === 'string' ? s.name : '', uid: typeof s.uid === 'string' ? s.uid : '',
    guest: Boolean(s.guest), at: Number(s.at) || 0 };
};
export const setSession = (role, email = '', name = '', uid = '') => write(SESSION_KEY, { role, email: String(email).trim().toLowerCase().slice(0,254), uid, guest: !email, name: String(name).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,60), at: Date.now() });
export const clearSession = () => { localStorage.removeItem(SESSION_KEY); window.dispatchEvent(new Event('instprint-session-change')); };

// Vendor-editable shop state: open/closed, rates, stationery price/stock
// overrides keyed "itemId:variantId" -> { price, inStock }.
export function getShopState() {
  const saved = read(SHOP_KEY, {});
  return {
    open: saved.open !== false,
    rates: { ...DEFAULT_RATES, ...(saved.rates || {}) },
    overrides: saved.overrides || {},
  };
}
export function saveShopState(patch) {
  write(SHOP_KEY, { ...getShopState(), ...patch });
}

// Stationery lines per order code (not in Firestore allowlist yet).
export const getOrderExtras = () => read(EXTRAS_KEY, {});
export function saveOrderExtras(code, extras) {
  write(EXTRAS_KEY, { ...getOrderExtras(), [code]: extras });
}

// Orders for the campus shop, newest first. Poll-friendly.
// Local cancel overrides: if Firestore rules reject the cancel update
// (rules not yet published), the order still shows Cancelled on this
// device and polling can never revert it back to Placed.
export function markOrderCancelled(order) {
  const ids = read(CANCELLED_KEY, []);
  const key = order?.id || order?.code;
  if (key && !ids.includes(key)) write(CANCELLED_KEY, [...ids.slice(-99), key]);
}
export async function listShopOrders() {
  const orders = await listItems('orders');
  const cancelled = new Set(read(CANCELLED_KEY, []));
  return orders
    .filter((o) => o.shopId === CAMPUS_SHOP.id)
    .map((o) => (cancelled.has(o.id) || cancelled.has(o.code) ? { ...o, status: 'Cancelled' } : o))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Re-render hook helper: subscribe to same-tab session changes + cross-tab
// storage events. Returns unsubscribe.
export function onSessionChange(fn) {
  window.addEventListener('instprint-session-change', fn);
  window.addEventListener('storage', fn);
  return () => {
    window.removeEventListener('instprint-session-change', fn);
    window.removeEventListener('storage', fn);
  };
}

export const STATUS_FLOW = ['Placed', 'Accepted', 'Printing', 'Ready', 'Collected'];
export const STATUS_LABEL = {
  Placed: 'New order', Accepted: 'Accepted', Printing: 'Printing',
  Ready: 'Ready to collect', Collected: 'Collected', Cancelled: 'Cancelled',
};
