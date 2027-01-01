// Demo layer for the restructured surfaces.
//
// Honest scope: "Enter as student/vendor" is a DEMO login (labelled in the
// UI) so the guide demo needs no OTP wait. Real launch replaces this with
// Firebase Auth + server-set role claims (see SECURITY.md). Orders still go
// through the existing store: Firebase when configured (shared across
// devices, hardened rules), localStorage otherwise (same browser).
// Vendor catalogue edits + stationery lines ride in localStorage because the
// current Firestore rules intentionally allowlist order/shop fields; they
// sync across tabs via the storage event.
import { listItems } from './store.js';
import { DEFAULT_RATES } from '../data/catalogue.js';

export const DEMO_SHOP = {
  id: 'demo-campus-shop',
  name: 'Campus Print Shop',
  location: 'Near main gate · MIT ADT',
  phone: '',
  open: true,
  opensAt: 8,
  closesAt: 20,
  rates: { ...DEFAULT_RATES },
  demo: true,
};

export const DEMO_STUDENT = { name: 'Aadarsh (demo student)', phone: '9876543210' };

const SESSION_KEY = 'instprint-demo-session-v1';
const SHOP_KEY = 'instprint-demo-shop-v1';
const EXTRAS_KEY = 'instprint-demo-order-extras-v1';

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota: demo still works in-memory */ }
  window.dispatchEvent(new Event('instprint-demo-change'));
};

export const getSession = () => read(SESSION_KEY, null);
export const setSession = (role) => write(SESSION_KEY, { role, at: Date.now() });
export const clearSession = () => { localStorage.removeItem(SESSION_KEY); window.dispatchEvent(new Event('instprint-demo-change')); };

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

// Orders for the demo shop, newest first. Poll-friendly.
export async function listDemoOrders() {
  const orders = await listItems('orders');
  return orders
    .filter((o) => o.shopId === DEMO_SHOP.id)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Re-render hook helper: subscribe to same-tab demo changes + cross-tab
// storage events. Returns unsubscribe.
export function onDemoChange(fn) {
  window.addEventListener('instprint-demo-change', fn);
  window.addEventListener('storage', fn);
  return () => {
    window.removeEventListener('instprint-demo-change', fn);
    window.removeEventListener('storage', fn);
  };
}

export const STATUS_FLOW = ['Placed', 'Accepted', 'Printing', 'Ready', 'Collected'];
export const STATUS_LABEL = {
  Placed: 'New order', Accepted: 'Accepted', Printing: 'Printing',
  Ready: 'Ready to collect', Collected: 'Collected',
};
