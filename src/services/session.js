// Session + shop state for the student / vendor surfaces.
//
// Login is Clerk free 6-digit email OTP. Role is local session
// state for now; server-set role claims + private rules are launch steps. Orders go through the existing store:
// Firebase when configured (shared across devices, hardened rules),
// localStorage otherwise (same browser). Vendor catalogue edits +
// stationery lines ride in localStorage because the current Firestore
// rules intentionally allowlist order/shop fields; they sync across tabs
// via the storage event.
import { addItem, listItems, updateItem } from './store.js';
import { visibleOrders } from '../utils/orders.js';
import { DEFAULT_RATES, sanitizeCustomItems } from '../data/catalogue.js';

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
const OWNED_KEY = 'instprint-owned-orders-v1';
// Guest ("showing only") data lives ONLY in sessionStorage under the
// current guestId: never Firestore, never localStorage. A new guest
// entry or logout wipes it, so every showing-only visit starts fresh
// with no orders and can never see real logged-in orders.
const GUEST_ORDERS_KEY = 'instprint-guest-orders-v1';
const GUEST_EXTRAS_KEY = 'instprint-guest-extras-v1';
const GUEST_SHOP_KEY = 'instprint-guest-shop-v1';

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

const readTab = (key, fallback) => {
  try {
    const raw = sessionStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch { return fallback; }
};
const writeTab = (key, value) => {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ }
  window.dispatchEvent(new Event('instprint-session-change'));
};
export function clearGuestData() {
  try {
    sessionStorage.removeItem(GUEST_ORDERS_KEY);
    sessionStorage.removeItem(GUEST_EXTRAS_KEY);
    sessionStorage.removeItem(GUEST_SHOP_KEY);
  } catch { /* ignore */ }
}
const newGuestId = () => {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

export const getSession = () => {
  const s = read(SESSION_KEY, null);
  if (!s || !['student', 'vendor'].includes(s.role)) return null;
  return { role: s.role, email: typeof s.email === 'string' ? s.email : '',
    name: typeof s.name === 'string' ? s.name : '', uid: typeof s.uid === 'string' ? s.uid : '',
    guest: Boolean(s.guest), guestId: typeof s.guestId === 'string' ? s.guestId : '', at: Number(s.at) || 0 };
};
const cleanName = (name) => String(name).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
// Real login (email present) or role switch. Switching student<->vendor
// inside one guest visit keeps the same guestId + guest orders, so the
// showing-only flow (place as student, see queue as vendor) still works.
// A real login wipes any guest data first.
export const setSession = (role, email = '', name = '', uid = '') => {
  const cleanEmail = String(email).trim().toLowerCase().slice(0,254);
  const prev = getSession();
  if (cleanEmail) clearGuestData();
  const guestId = cleanEmail ? '' : (prev?.guest && prev.guestId ? prev.guestId : newGuestId());
  if (!cleanEmail && guestId !== prev?.guestId) clearGuestData();
  write(SESSION_KEY, { role, email: cleanEmail, uid, guest: !cleanEmail, guestId, name: cleanName(name), at: Date.now() });
};
// Every "Continue without login" entry is a brand-new guest visit:
// fresh guestId, guest orders/extras/shop edits wiped, no orders shown.
export const startGuestSession = (role, name = '') => {
  clearGuestData();
  write(SESSION_KEY, { role, email: '', uid: '', guest: true, guestId: newGuestId(), name: cleanName(name), at: Date.now() });
};
export const clearSession = () => { clearGuestData(); localStorage.removeItem(SESSION_KEY); window.dispatchEvent(new Event('instprint-session-change')); };

// Vendor-editable shop state: open/closed, rates, stationery price/stock
// overrides keyed "itemId:variantId" -> { price, inStock }.
export function getShopState() {
  const saved = getSession()?.guest ? readTab(GUEST_SHOP_KEY, {}) : read(SHOP_KEY, {});
  return {
    open: saved.open !== false,
    rates: { ...DEFAULT_RATES, ...(saved.rates || {}) },
    overrides: saved.overrides || {},
    customItems: sanitizeCustomItems(saved.customItems),
  };
}
export function saveShopState(patch) {
  const next = { ...getShopState(), ...patch };
  if (getSession()?.guest) writeTab(GUEST_SHOP_KEY, next);
  else write(SHOP_KEY, next);
}

// Stationery lines per order code (not in Firestore allowlist yet).
export const getOrderExtras = () => (getSession()?.guest ? readTab(GUEST_EXTRAS_KEY, {}) : read(EXTRAS_KEY, {}));
export function saveOrderExtras(code, extras) {
  const next = { ...getOrderExtras(), [code]: extras };
  if (getSession()?.guest) writeTab(GUEST_EXTRAS_KEY, next);
  else write(EXTRAS_KEY, next);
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
const guestOrders = () => {
  const session = getSession();
  const saved = readTab(GUEST_ORDERS_KEY, null);
  if (!session?.guest || !saved || saved.guestId !== session.guestId || !Array.isArray(saved.orders)) return [];
  return saved.orders;
};
const saveGuestOrders = (orders) => {
  const session = getSession();
  if (session?.guest) writeTab(GUEST_ORDERS_KEY, { guestId: session.guestId, orders });
};
// Order codes this device placed while logged in (ownership fallback
// until updated Firestore rules allowing customerEmail are published).
export const ownedOrderCodes = (email) => {
  const all = read(OWNED_KEY, {});
  return new Set(Array.isArray(all[email]) ? all[email] : []);
};
export function rememberOwnedOrder(email, code) {
  if (!email || !code) return;
  const all = read(OWNED_KEY, {});
  const codes = Array.isArray(all[email]) ? all[email] : [];
  if (!codes.includes(code)) write(OWNED_KEY, { ...all, [email]: [...codes.slice(-199), code] });
}

export async function listShopOrders() {
  const session = getSession();
  if (!session) return []; // logged out: never fetch/show real orders
  if (session.guest) {
    return [...guestOrders()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }
  const orders = await listItems('orders');
  const cancelled = new Set(read(CANCELLED_KEY, []));
  return visibleOrders(orders, session, ownedOrderCodes(session.email))
    .filter((o) => o.shopId === CAMPUS_SHOP.id)
    .map((o) => (cancelled.has(o.id) || cancelled.has(o.code) ? { ...o, status: 'Cancelled' } : o))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Place an order in the right world: guest -> sessionStorage only
// (never Firestore, invisible to real vendor/student), logged-in ->
// Firestore tagged with the student's email for ownership filtering.
export async function createShopOrder(order) {
  const session = getSession();
  if (session?.guest) {
    const saved = { ...order, id: `guest-${newGuestId()}`, createdAt: Date.now(), guest: true };
    saveGuestOrders([saved, ...guestOrders()]);
    return saved;
  }
  const email = session?.email || '';
  try {
    const saved = await addItem('orders', { ...order, customerEmail: email });
    rememberOwnedOrder(email, saved.code);
    return saved;
  } catch {
    // Updated rules (customerEmail allowlist) may not be published yet:
    // retry without the new field so ordering never breaks; local
    // owned-code memory still scopes the student's own list.
    const saved = await addItem('orders', order);
    rememberOwnedOrder(email, saved.code);
    return saved;
  }
}

export async function updateShopOrder(id, changes) {
  if (getSession()?.guest) {
    saveGuestOrders(guestOrders().map((o) => (o.id === id ? { ...o, ...changes } : o)));
    return;
  }
  await updateItem('orders', id, changes);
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
