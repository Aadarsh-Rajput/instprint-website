// Stationery selector restored from the previous main page, now living
// inside the student Print section: same shop-grid cards, same glass
// bottom-sheet chooser, Indian brands, no preselect, add to total.
import { useEffect, useRef, useState } from 'react';
import { STATIONERY } from '../data/catalogue.js';
import { formatRupees } from '../utils/pricing.js';

const iconProps = {
  viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8',
  strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
};

// Same item icons as the previous main-page stationery section.
const ICONS = {
  pen: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>,
  pencil: <><path d="m14.5 5.5 4 4L8 20H4v-4Z" /><path d="m12.5 7.5 4 4" /></>,
  notebook: <><path d="M6 3h13v18H6z" /><path d="M6 7H4M6 12H4M6 17H4M10 8h5" /></>,
  file: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /></>,
  scale: <><rect x="2.5" y="9" width="19" height="6" rx="1" /><path d="M7 9v3M11 9v3M15 9v3M19 9v3" /></>,
  highlighter: <><path d="m9 11 6-7 4 4-6 7H9Z" /><path d="M9 11l-4 4v4h4l4-4M5 21h14" /></>,
  sticky: <><path d="M5 3h14v11l-5 5H5z" /><path d="M19 14h-5v5" /></>,
  eraser: <><path d="m7 21-4.3-4.3a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4L13 21" /><path d="M22 21H7" /><path d="m5 11 9 9" /></>,
  calculator: <><rect x="5" y="2.5" width="14" height="19" rx="2" /><path d="M8.5 6.5h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01" /></>,
};

export default function StationeryPicker({ cart, onSetQty, priceOf, inStockOf, stationeryTotal, grandTotal, items = STATIONERY }) {
  const [modalItem, setModalItem] = useState(null);
  const [modalVariant, setModalVariant] = useState(null);
  const [modalQty, setModalQty] = useState(1);
  const modalCloseRef = useRef(null);
  const lastTriggerRef = useRef(null);

  const itemQty = (id) => items.find((i) => i.id === id).variants
    .reduce((sum, v) => sum + (cart[`${id}:${v.id}`] || 0), 0);
  const cartLines = items.flatMap((item) => item.variants
    .filter((v) => (cart[`${item.id}:${v.id}`] || 0) > 0)
    .map((v) => ({ item, variant: v, qty: cart[`${item.id}:${v.id}`] })));

  const openModal = (item, event) => {
    lastTriggerRef.current = event?.currentTarget || null;
    // Never preselect: the user chooses a variant first, every time.
    setModalItem(item);
    setModalVariant(null);
    setModalQty(1);
  };
  const closeModal = () => {
    setModalItem(null);
    lastTriggerRef.current?.focus?.();
  };

  useEffect(() => {
    if (!modalItem) return undefined;
    modalCloseRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('modal-open');
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') {
        const sheet = document.querySelector('.sheet');
        const focusable = sheet ? [...sheet.querySelectorAll('button:not(:disabled), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')] : [];
        if (!focusable.length) return;
        const first = focusable[0]; const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalItem]);

  return (
    <section className="stationery-section print-stationery" aria-label="Stationery">
      <div className="stationery-section-head">
        <h2>Add stationery</h2>
        <p className="stationery-section-sub">Indian brands · joins your print total</p>
      </div>
      <div className="shop-grid">
        {items.map((item) => {
          const qty = itemQty(item.id);
          const available = item.variants.filter((v) => inStockOf(item, v));
          const from = available.length ? Math.min(...available.map((v) => priceOf(item, v))) : null;
          return (
            <article key={item.id}
              className={`shop-card${qty > 0 ? ' selected' : ''}`}
              onClick={(e) => openModal(item, e)}>
              {qty > 0 && <span className="shop-badge" aria-hidden="true">{qty}</span>}
              <span className="shop-icon"><svg {...iconProps}>{ICONS[item.id] || <><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></>}</svg></span>
              <span className="shop-meta">
                <h3 className="shop-name">{item.name}</h3>
                <p className="shop-from">
                  {from === null ? 'Out of stock' : <>from {formatRupees(from)}<span className="shop-options"> · {item.variants.length} options</span></>}
                </p>
              </span>
              <button type="button" className="shop-add"
                aria-label={`Add ${item.name}${from === null ? '' : `, from ${formatRupees(from)}`}${qty ? `, ${qty} added` : ''}`}
                onClick={(e) => { e.stopPropagation(); openModal(item, e); }}>
                {qty > 0 ? 'Edit' : 'Add'}
              </button>
            </article>
          );
        })}
      </div>

      <div className="cart-strip" aria-label="Stationery added">
        {cartLines.length > 0 && (
          <ul className="cart-lines">
            {cartLines.map(({ item, variant, qty }) => (
              <li key={`${item.id}:${variant.id}`} className="cart-line">
                <span className="cart-line-name">
                  {item.name} · {variant.label}
                  <small>{formatRupees(priceOf(item, variant))} each</small>
                </span>
                <span className="cart-line-qty">
                  <button type="button" aria-label={`Decrease ${item.name} ${variant.label}`}
                    onClick={() => onSetQty(item, variant, qty - 1)}>−</button>
                  <span aria-label={`Quantity ${qty}`}>{qty}</span>
                  <button type="button" aria-label={`Increase ${item.name} ${variant.label}`}
                    disabled={qty >= 10}
                    onClick={() => onSetQty(item, variant, qty + 1)}>+</button>
                </span>
                <span className="cart-line-total">{formatRupees(qty * priceOf(item, variant))}</span>
                <button type="button" className="cart-remove"
                  aria-label={`Remove ${item.name} ${variant.label}`}
                  onClick={() => onSetQty(item, variant, 0)}>×</button>
              </li>
            ))}
          </ul>
        )}
        <div className="cart-strip-foot">
          <p className="cart-totals">
            <span>Stationery <strong>{formatRupees(stationeryTotal)}</strong></span>
            <span>Grand total <strong>{formatRupees(grandTotal)}</strong></span>
          </p>
        </div>
      </div>

      {modalItem && (
        <div className="sheet-backdrop" onClick={closeModal}>
          <div className="sheet" role="dialog" aria-modal="true"
            aria-label={`Choose ${modalItem.name}`}
            onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h3>{modalItem.name}</h3>
              <button type="button" ref={modalCloseRef} className="sheet-close"
                aria-label={`Close ${modalItem.name} options`} onClick={closeModal}>×</button>
            </div>
            <div className="sheet-variants" role="radiogroup" aria-label={`${modalItem.name} options`}>
              {modalItem.variants.map((v) => {
                const inCart = cart[`${modalItem.id}:${v.id}`] || 0;
                const selected = modalVariant?.id === v.id;
                const inStock = inStockOf(modalItem, v);
                return (
                  <button key={v.id} type="button" role="radio" aria-checked={selected}
                    disabled={!inStock}
                    className={`sheet-variant${selected ? ' selected' : ''}`}
                    onClick={() => {
                      setModalVariant(v);
                      setModalQty(inCart > 0 ? inCart : 1);
                    }}>
                    <span className="sheet-radio" aria-hidden="true" />
                    {v.dot && <span className="variant-dot" style={{ background: v.dot }} aria-hidden="true" />}
                    <span className="sheet-variant-label">
                      {v.label}
                      {v.sub && <small>{v.sub}</small>}
                      {!inStock && <small className="sheet-incart">Out of stock</small>}
                      {inStock && inCart > 0 && <small className="sheet-incart">{inCart} in your total</small>}
                    </span>
                    <span className="sheet-variant-price">{formatRupees(priceOf(modalItem, v))}</span>
                  </button>
                );
              })}
            </div>
            {modalVariant?.punch && (
              <p className="sheet-punch-hint">This file needs punched pages — 2-hole punching is free and turns on for your print.</p>
            )}
            {modalItem.note && <p className="sheet-note">{modalItem.note}</p>}
            <div className="sheet-foot">
              <div className="qty-stepper sheet-qty">
                <button type="button" aria-label={`Decrease ${modalItem.name} quantity`}
                  disabled={!modalVariant || modalQty <= 0}
                  onClick={() => setModalQty(Math.max(0, modalQty - 1))}>−</button>
                <span className="stepper-value" aria-label={`Quantity ${modalQty}`}>{modalQty}</span>
                <button type="button" aria-label={`Increase ${modalItem.name} quantity`}
                  disabled={!modalVariant || modalQty >= 10}
                  onClick={() => setModalQty(Math.min(10, modalQty + 1))}>+</button>
              </div>
              <button type="button" className="btn primary big sheet-add" disabled={!modalVariant}
                onClick={() => { if (!modalVariant) return; onSetQty(modalItem, modalVariant, modalQty); closeModal(); }}>
                {!modalVariant
                  ? 'Choose an option'
                  : modalQty === 0
                    ? 'Remove from total'
                    : <>Add to total · {formatRupees(modalQty * priceOf(modalItem, modalVariant))}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
