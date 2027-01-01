// Pure order helpers (no browser/Firebase imports, unit-testable).

const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

// Fill safe defaults so student/vendor pages render any saved/remote
// record (older or partial Firestore orders) without "undefined pages"
// or NaN totals.
export function normalizeOrder(item) {
  if (!item || typeof item !== 'object') return null;
  const pages = Math.max(0, Math.floor(num(item.pages)));
  return {
    ...item,
    code: String(item.code || ''),
    phone: String(item.phone || ''),
    fileName: String(item.fileName || 'Print order'),
    customerName: String(item.customerName || 'Student'),
    status: ['Placed', 'Accepted', 'Printing', 'Ready', 'Collected', 'Cancelled'].includes(item.status)
      ? item.status : 'Placed',
    pages,
    colourPages: Math.min(pages, Math.max(0, Math.floor(num(item.colourPages)))),
    copies: Math.max(1, Math.floor(num(item.copies, 1))),
    paper: item.paper === 'A3' ? 'A3' : 'A4',
    duplex: Boolean(item.duplex),
    options: item.options && typeof item.options === 'object' ? item.options : {},
    total: Math.max(0, num(item.total)),
    createdAt: num(item.createdAt),
    otp: String(item.otp || ''),
    customerEmail: String(item.customerEmail || '').trim().toLowerCase(),
  };
}

// Cheap change signature for 8s polling. JSON.stringify of whole orders
// re-serialised stored file data URLs (up to ~650 KB each) every poll,
// janking the phone after login. Compare only fields the UI shows,
// plus file presence/length so vendor download links still refresh.
export function ordersSignature(orders) {
  return (orders || []).map((o) => [
    o.id, o.code, o.status, o.total, o.createdAt, o.pages, o.colourPages,
    o.copies, o.paper, o.duplex ? 1 : 0, o.fileName, o.customerName,
    o.fileStored ? 1 : 0, o.fileDataUrl ? o.fileDataUrl.length : 0,
    o.fileUrl || '', o.otp || '',
  ].join(':')).join('|');
}

// Who may see which real (Firestore) orders. Guests never reach here
// (their orders live in sessionStorage only). A logged-in student sees
// only their own orders (email tag, or codes this device placed while
// logged in as them). A logged-in vendor sees only real student orders
// (email-tagged) — legacy/guest-era untagged orders stay hidden.
// Logged out sees nothing.
export function visibleOrders(orders, session, ownedCodes = new Set()) {
  if (!session || session.guest || !session.email) return [];
  const email = String(session.email).trim().toLowerCase();
  return (orders || []).filter((o) => {
    const owner = String(o.customerEmail || '').trim().toLowerCase();
    if (session.role === 'vendor') return Boolean(owner);
    if (session.role === 'student') return owner === email || ownedCodes.has(o.code);
    return false;
  });
}
