// Indian-brand stationery catalogue (shared by student Print + vendor Items).
export const STATIONERY = [
  { id: 'pen', name: 'Pen',
    variants: [
      { id: 'cello-butterflow-blue', label: 'Cello Butterflow', sub: 'Ball pen · Blue', price: 10 },
      { id: 'reynolds-045-blue', label: 'Reynolds 045', sub: 'Ball pen · Blue', price: 10 },
      { id: 'flair-writometer-blue', label: 'Flair Writo-meter', sub: 'Ball pen · Blue', price: 15 },
      { id: 'cello-gel-blue', label: 'Cello Gel', sub: 'Gel pen · Blue', price: 20 },
      { id: 'classmate-gel-black', label: 'Classmate Gel', sub: 'Gel pen · Black', price: 20 },
    ] },
  { id: 'pencil', name: 'Pencil',
    variants: [
      { id: 'nataraj', label: 'Nataraj', sub: 'HB pencil', price: 5 },
      { id: 'apsara', label: 'Apsara', sub: 'HB pencil', price: 6 },
      { id: 'classmate', label: 'Classmate', sub: 'HB pencil', price: 8 },
      { id: 'faber-castell', label: 'Faber-Castell', sub: 'HB pencil', price: 10 },
    ] },
  { id: 'notebook', name: 'Notebook',
    variants: [
      { id: 'classmate-40', label: 'Classmate · 40 pages', sub: 'Single line', price: 30 },
      { id: 'classmate-60', label: 'Classmate · 60 pages', sub: 'Single line', price: 45 },
      { id: 'classmate-100', label: 'Classmate · 100 pages', sub: 'Single line', price: 60 },
      { id: 'camlin-100', label: 'Camlin · 100 pages', sub: 'Single line', price: 55 },
      { id: 'classmate-200', label: 'Classmate · 200 pages', sub: 'Single line', price: 110 },
    ] },
  { id: 'file', name: 'File',
    variants: [
      { id: 'transparent-button', label: 'Transparent button file', sub: 'No punching needed', price: 25 },
      { id: 'paper', label: 'Paper file', sub: 'No punching needed', price: 20 },
      { id: 'ring', label: 'Ring file', sub: 'Needs punching — free', price: 80, punch: true },
      { id: 'lever-arch', label: 'Lever arch file', sub: 'Needs punching — free', price: 130, punch: true },
    ] },
  { id: 'scale', name: 'Scale',
    variants: [
      { id: 'camlin-30', label: 'Camlin 30 cm', sub: 'Plastic scale', price: 20 },
      { id: 'classmate-30', label: 'Classmate 30 cm', sub: 'Plastic scale', price: 25 },
      { id: 'steel-30', label: 'Steel scale 30 cm', sub: 'Metal scale', price: 60 },
    ] },
  { id: 'highlighter', name: 'Highlighter',
    variants: [
      { id: 'camlin-yellow', label: 'Camlin · Yellow', price: 25, dot: '#facc15' },
      { id: 'camlin-pink', label: 'Camlin · Pink', price: 25, dot: '#f472b6' },
      { id: 'camlin-green', label: 'Camlin · Green', price: 25, dot: '#4ade80' },
      { id: 'camlin-blue', label: 'Camlin · Blue', price: 25, dot: '#38bdf8' },
      { id: 'faber-yellow', label: 'Faber-Castell · Yellow', price: 35, dot: '#facc15' },
    ] },
  { id: 'sticky', name: 'Sticky notes',
    variants: [
      { id: 'small-yellow', label: 'Small 3×3 · Yellow', sub: '100 sheets', price: 30, dot: '#fde047' },
      { id: 'small-pink', label: 'Small 3×3 · Pink', sub: '100 sheets', price: 30, dot: '#f9a8d4' },
      { id: 'big-yellow', label: 'Big 3×5 · Yellow', sub: '100 sheets', price: 50, dot: '#fde047' },
      { id: 'big-pink', label: 'Big 3×5 · Pink', sub: '100 sheets', price: 50, dot: '#f9a8d4' },
    ] },
  { id: 'eraser', name: 'Eraser',
    variants: [
      { id: 'nataraj', label: 'Nataraj', sub: 'Dust-free eraser', price: 5 },
      { id: 'apsara', label: 'Apsara', sub: 'Dust-free eraser', price: 6 },
    ] },
  { id: 'calculator', name: 'Calculator',
    note: 'Casio prices are approximate online prices in India — shop price confirmed before ordering.',
    variants: [
      { id: 'casio-hl-815l', label: 'Casio HL-815L', sub: 'Basic · 8-digit display', price: 175 },
      { id: 'casio-mj-120d', label: 'Casio MJ-120D', sub: 'Desktop · 12-digit, check & correct', price: 545 },
      { id: 'casio-fx-82ms-2', label: 'Casio fx-82MS-2', sub: 'Scientific · 240 functions', price: 589 },
      { id: 'casio-fx-82es-plus-2', label: 'Casio fx-82ES PLUS-2', sub: 'Scientific · Natural display, 252 functions', price: 745 },
      { id: 'casio-fx-991ms-2', label: 'Casio fx-991MS-2', sub: 'Scientific · 401 functions', price: 1237 },
      { id: 'casio-fx-991es-plus-2', label: 'Casio fx-991ES PLUS-2', sub: 'Scientific · Natural display, 417 functions', price: 1475 },
      { id: 'casio-fx-991cw', label: 'Casio fx-991CW ClassWiz', sub: 'Scientific · High-resolution display', price: 1495 },
    ] },
];

export const DEFAULT_RATES = { bw: 2, colour: 10, binding: 40, lamination: 30, staple: 0 };

// Vendor-added items: flat entries { id, name, label, price, inStock }
// stored in shop state (guest = sessionStorage, logged-in = localStorage).
// Merged into the catalogue: a name matching an existing item (e.g. "Pen")
// adds a brand option under it; a new name becomes its own student card.
const cleanText = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export function sanitizeCustomItems(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.slice(0, 50).flatMap((e) => {
    const id = cleanText(e?.id, 40);
    const name = cleanText(e?.name, 40);
    const label = cleanText(e?.label, 60);
    if (!id || !name || !label || seen.has(id) || !/^[a-z0-9-]+$/i.test(id)) return [];
    seen.add(id);
    return [{ id, name, label,
      price: Math.max(0, Math.min(100000, Math.round(Number(e?.price) || 0))),
      inStock: e?.inStock !== false }];
  });
}
export function mergeCatalogue(customItems) {
  const items = STATIONERY.map((i) => ({ ...i, variants: [...i.variants] }));
  for (const entry of sanitizeCustomItems(customItems)) {
    let item = items.find((i) => i.name.toLowerCase() === entry.name.toLowerCase());
    if (!item) {
      item = { id: `custom-${entry.id}`, name: entry.name, custom: true, variants: [] };
      items.push(item);
    }
    item.variants.push({ id: entry.id, label: entry.label, price: entry.price,
      inStock: entry.inStock, customEntryId: entry.id });
  }
  return items;
}
