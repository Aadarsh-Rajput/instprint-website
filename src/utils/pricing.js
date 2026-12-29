// Price calculation. Kept separate from the UI so it is easy to explain and
// test: colour pages and B/W pages are charged at different rates, duplex
// does not change the per-page price, finishing options are flat add-ons.

export function calculatePrice({ pages, colourPages, copies, options, rates }) {
  const bwPages = Math.max(pages - colourPages, 0);
  const perCopy =
    bwPages * rates.bw +
    colourPages * rates.colour +
    (options.binding ? rates.binding : 0) +
    (options.lamination ? rates.lamination : 0) +
    (options.staple ? rates.staple : 0);
  return {
    bwPages,
    colourPages,
    perCopy,
    total: perCopy * copies,
  };
}

export const formatRupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

export const makeOrderCode = () =>
  'IP-' + Math.random().toString(36).slice(2, 7).toUpperCase();

export const makeOtp = () => String(Math.floor(1000 + Math.random() * 9000));

export const makeGroupCode = () =>
  Math.random().toString(36).slice(2, 8).toUpperCase();
