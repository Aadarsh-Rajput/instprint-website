// Price calculation. Kept separate from the UI so it is easy to explain and
// test: colour pages and B/W pages are charged at different rates, duplex
// does not change the per-page price, finishing options are flat add-ons.

const safeCount = (value, min = 0) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.max(n, min) : min;
};

export function calculatePrice({ pages, colourPages, copies, options = {}, rates = {} }) {
  // Defensive clamping: colour pages can never exceed total pages, and
  // copies can never be below 1, so the summary can never charge for an
  // impossible combination even if a form field holds a bad value.
  const totalPages = safeCount(pages);
  const colour = Math.min(safeCount(colourPages), totalPages);
  const copyCount = safeCount(copies, 1);
  const bwPages = totalPages - colour;
  const rate = (key) => {
    const n = Number(rates[key]);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const perCopy =
    bwPages * rate('bw') +
    colour * rate('colour') +
    (options.binding ? rate('binding') : 0) +
    (options.lamination ? rate('lamination') : 0) +
    (options.staple ? rate('staple') : 0);
  return {
    pages: totalPages,
    bwPages,
    colourPages: colour,
    copies: copyCount,
    perCopy,
    total: perCopy * copyCount,
  };
}

export const formatRupees = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN')}`;

// Codes/OTPs use crypto randomness (Math.random is predictable).
const randomInt = (max) => {
  // Rejection sampling avoids modulo bias in codes/OTPs.
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % max;
};
const randomCode = (length) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length }, () => chars[randomInt(chars.length)]).join('');
};

export const makeOrderCode = () => 'IP-' + randomCode(8);

export const makeOtp = () => String(100000 + randomInt(900000));

export const makeGroupCode = () => randomCode(8);

// Is a shop open right now? Shops carry opensAt/closesAt as 24h numbers
// (8 and 20 = 8 AM to 8 PM). Older saved shops without hours fall back to
// their stored `open` flag; the seeded sample shop defaults to 8 AM-8 PM.
export function shopHours(shop) {
  if (!shop) return null;
  const opensAt = Number(shop.opensAt);
  const closesAt = Number(shop.closesAt);
  if (Number.isFinite(opensAt) && Number.isFinite(closesAt) && closesAt > opensAt) {
    return { opensAt, closesAt };
  }
  if (shop.id === 'sample-shop') return { opensAt: 8, closesAt: 20 };
  return null;
}

export function isShopOpenNow(shop, now = new Date()) {
  const hours = shopHours(shop);
  if (!hours) return Boolean(shop && shop.open);
  const hour = now.getHours() + now.getMinutes() / 60;
  return hour >= hours.opensAt && hour < hours.closesAt;
}

export function formatHour(hour24) {
  const h = Math.floor(hour24);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:00 ${suffix}`;
}
