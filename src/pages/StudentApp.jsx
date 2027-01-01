// Student surface: Home · Print · Orders · Profile.
// The ONLY ordering flow in the product lives here (Print tab).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppBar, BottomNav, DesktopNav, LoginScreen, EmptyNote, Icon, Segmented, StatusPill, Stepper } from '../components/app-ui.jsx';
import { showToast } from '../components/Toast.jsx';
import StationeryPicker from '../components/StationeryPicker.jsx';
import { ExamplePanel, FaqList, FeaturesGrid, HowSteps, RatesList, ServicesGrid, StationeryTeaser, StatusTimeline, SummaryRows } from '../components/app-content.jsx';
import { mergeCatalogue } from '../data/catalogue.js';
import { uploadDocument } from '../services/store.js';
import {
  CAMPUS_SHOP, STUDENT, clearSession, getOrderExtras, getSession, getShopState,
  createShopOrder, listShopOrders, markOrderCancelled, onSessionChange, saveOrderExtras, setSession, updateShopOrder,
} from '../services/session.js';
import { signOutAuth } from '../services/auth.js';
import { ordersSignature } from '../utils/orders.js';
import { calculatePrice, formatRupees, makeOrderCode, makeOtp } from '../utils/pricing.js';
import { sanitizeFileName, validateUploadFile } from '../utils/security.js';
// pdf.js loads lazily on first PDF pick, keeping first paint light.

const TABS = [['home', 'Home', 'home'], ['print', 'Print', 'printer'], ['orders', 'Orders', 'receipt'], ['profile', 'Profile', 'user']];

function useOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const identityRef = useRef('');
  const load = useCallback(async () => {
    const sess = getSession();
    const identity = sess ? `${sess.role}:${sess.email}:${sess.guestId || ''}` : 'none';
    if (identity !== identityRef.current) { identityRef.current = identity; setOrders([]); setLoading(true); }
    try { const next = await listShopOrders(); setOrders((prev) => (ordersSignature(prev) === ordersSignature(next) ? prev : next)); setError(''); }
    catch { setError('Could not load orders. Check connection.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, 8000); // status sync, paused when tab hidden
    const off = onSessionChange(load);
    return () => { clearInterval(id); off(); };
  }, [load]);
  const patchOrder = useCallback((id, patch) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }, []);
  return { orders, loading, error, reload: load, patchOrder };
}

function OrderCard({ order, extras, onChanged }) {
  const lines = extras?.stationery || [];
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const canCancel = onChanged && (order.status === 'Placed' || order.status === 'Accepted');
  async function cancelOrder() {
    if (busy) return;
    setBusy(true);
    // Optimistic + local override first: UI shows Cancelled immediately
    // and polling / unpublished Firestore rules cannot revert it.
    if (!getSession()?.guest) markOrderCancelled(order);
    onChanged(order.id);
    showToast('Order cancelled.');
    try { await updateShopOrder(order.id, { status: 'Cancelled' }); }
    catch { /* local override keeps Cancelled on this device */ }
  }
  return (
    <article className="order-card">
      <div className="order-card-head">
        <strong>{order.fileName || 'Print order'}</strong>
        <StatusPill status={order.status} />
      </div>
      <p className="order-meta">
        {order.pages} pages · {order.colourPages} colour · {order.copies} {order.copies === 1 ? 'copy' : 'copies'} · {order.paper}
        {order.duplex ? ' · Back-to-back' : ' · Single side'}
      </p>
      {lines.length > 0 && (
        <p className="order-meta">+ {lines.map((l) => `${l.qty} × ${l.label}`).join(', ')}</p>
      )}
      <div className="order-card-foot">
        <span className="order-code">{order.code}</span>
        <strong>{formatRupees(order.total)}</strong>
      </div>
      {order.status === 'Ready' && (
        <div className="otp-banner">
          <Icon name="key" size={20} />
          <span>Show at counter</span>
          <strong aria-label={`Pickup OTP ${order.otp}`}>{order.otp}</strong>
        </div>
      )}
      {canCancel && !confirming && (
        <button type="button" className="btn btn-cancel" onClick={() => setConfirming(true)}>Cancel order</button>
      )}
      {canCancel && confirming && (
        <div className="cancel-confirm" role="group" aria-label="Confirm cancel order">
          <button type="button" className="btn btn-cancel-confirm" disabled={busy} onClick={cancelOrder}>
            {busy ? 'Cancelling…' : 'Yes, cancel'}
          </button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setConfirming(false)}>Keep order</button>
        </div>
      )}
    </article>
  );
}

function PrintFlow({ shop, rates, open, onPlaced, initialStep = 1 }) {
  const [step, setStep] = useState(initialStep);
  const [file, setFile] = useState(null);
  const [pages, setPages] = useState(12);
  const [colour, setColour] = useState(0);
  const [copies, setCopies] = useState(1);
  const [sides, setSides] = useState('single');
  const [paper, setPaper] = useState('A4');
  const [finish, setFinish] = useState('staple');
  const [cart, setCart] = useState({}); // "itemId:variantId" -> qty
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scanNote, setScanNote] = useState('');
  const [scanning, setScanning] = useState(false);
  const scanToken = useRef(0);
  const fileRef = useRef(null);

  const shopStateNow = getShopState();
  const overrides = shopStateNow.overrides;
  const catalogue = mergeCatalogue(shopStateNow.customItems);
  const variantPrice = (item, v) => overrides[`${item.id}:${v.id}`]?.price ?? v.price;
  const variantInStock = (item, v) => (overrides[`${item.id}:${v.id}`]?.inStock ?? v.inStock) !== false;

  // cartLines must be computed BEFORE price: price reads punch from it.
  // (It was declared after the useMemo, so rendering Print threw
  // "Cannot access 'cartLines' before initialization" and the whole
  // post-login Print page fell into the error boundary.)
  const cartLines = catalogue.flatMap((item) => item.variants
    .filter((v) => cart[`${item.id}:${v.id}`] > 0)
    .map((v) => ({ item, variant: v, qty: cart[`${item.id}:${v.id}`], price: variantPrice(item, v) })));
  const punch = cartLines.some((l) => l.variant.punch);

  const price = useMemo(() => calculatePrice({
    pages, colourPages: colour, copies,
    options: { binding: finish === 'spiral', lamination: finish === 'lamination', staple: finish === 'staple', punch },
    rates: {
      ...rates,
      bw: (sides === 'duplex' ? Math.min(rates.bw, 1.5) : rates.bw) * (paper === 'A3' ? 2 : 1),
      colour: rates.colour * (paper === 'A3' ? 2 : 1),
    },
  }), [pages, colour, copies, finish, rates, sides, paper, punch]);
  const stationeryTotal = cartLines.reduce((s, l) => s + l.qty * l.price, 0);
  const total = price.total + stationeryTotal;

  async function pickFile(f) {
    setError('');
    if (!f) return;
    const check = validateUploadFile(f);
    if (!check.ok) { setError(check.error || 'That file type is not supported.'); return; }
    setFile(f);
    const token = ++scanToken.current;
    setScanning(true);
    setScanNote('Reading file…');
    try {
      if (/pdf$/i.test(f.name) || f.type === 'application/pdf') {
        const { scanPdf } = await import('../utils/pdfScan.js');
        const scan = await scanPdf(f);
        if (token !== scanToken.current) return;
        if (scan?.pages) {
          const colourCount = scan.colourPageNumbers?.length || 0;
          setPages(Math.min(10000, scan.pages));
          setColour(Math.min(colourCount, Math.min(10000, scan.pages)));
          setScanNote(`${scan.pages} pages · ${colourCount} colour detected. Adjust if needed.`);
          setScanning(false);
          return;
        }
      }
      if (/^image\//.test(f.type)) { setPages(1); setColour(1); setScanNote('Photo added as 1 colour page.'); setScanning(false); return; }
      setScanNote('File added. Set page counts below.');
    } catch { if (token === scanToken.current) setScanNote('File added. Set page counts below.'); }
    finally { if (token === scanToken.current) setScanning(false); }
  }

  async function placeOrder() {
    if (!file || busy) return;
    if (cartLines.some((l) => !variantInStock(l.item, l.variant))) {
      setError('One stationery item just went out of stock. Remove it and try again.'); return;
    }
    setBusy(true); setError('');
    try {
      const code = makeOrderCode();
      const otp = makeOtp();
      const uploaded = await uploadDocument(file);
      await createShopOrder({
        code, otp, shopId: shop.id, shopName: shop.name,
        shopClosedAtOrder: !open, shopOpensAt: shop.opensAt,
        customerName: getSession()?.name || STUDENT.name, phone: STUDENT.phone,
        fileName: sanitizeFileName(file.name),
        fileUrl: uploaded.fileUrl, fileDataUrl: uploaded.fileDataUrl, fileStored: uploaded.fileStored,
        pages: price.pages, colourPages: price.colourPages, copies: price.copies,
        duplex: sides === 'duplex', paper,
        options: { binding: finish === 'spiral', lamination: finish === 'lamination', staple: finish === 'staple', punch: cartLines.some((l) => l.variant.punch) },
        total, status: 'Placed',
      });
      saveOrderExtras(code, {
        stationery: cartLines.map((l) => ({ label: l.variant.label, qty: l.qty, price: l.price })),
        finish, stationeryTotal, printTotal: price.total,
      });
      showToast(uploaded.fileStored ? 'Order placed. Shop has it now.' : 'Order placed. Carry the file on your phone.');
      onPlaced();
    } catch (err) {
      setError(`Could not place order: ${err?.message || 'try again.'}`);
    } finally { setBusy(false); }
  }

  const punchAutoFinish = useRef(null);
  const setQty = (item, variant, qty) => {
    const next = Math.max(0, Math.min(10, qty));
    const nextCart = { ...cart, [`${item.id}:${variant.id}`]: next };
    setCart(nextCart);
    const stillNeedsPunch = catalogue.some(({ id, variants }) =>
      variants.some((v) => v.punch && (nextCart[`${id}:${v.id}`] || 0) > 0));
    // Ring / lever file: free punching, spiral drops to staple; removing
    // the last such file restores spiral (same as previous main page).
    if (variant.punch && next > 0 && finish === 'spiral') {
      punchAutoFinish.current = 'spiral';
      setFinish('staple');
    } else if (!stillNeedsPunch && punchAutoFinish.current) {
      if (finish === 'staple') setFinish(punchAutoFinish.current);
      punchAutoFinish.current = null;
    }
  };

  return (
    <div className="flow">
      <ol className="flow-steps" aria-label="Order steps">
        {['File', 'Settings', 'Stationery', 'Review'].map((label, i) => (
          <li key={label} className={step === i + 1 ? 'active' : step > i + 1 ? 'done' : ''}>
            <span>{i + 1}</span>{label}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <section className="card">
          <h2>Your file</h2>
          <button type="button" className="dropzone" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={26} />
            <strong>{file ? sanitizeFileName(file.name) : 'Add PDF, Word or photo'}</strong>
            <small>{file ? 'Tap to change' : 'Max 25 MB'}</small>
          </button>
          <input ref={fileRef} type="file" hidden accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
          {scanNote && <p className="note" role="status">{scanNote}</p>}
          <Stepper label="Total pages" value={pages} min={1} max={10000}
            onChange={(v) => { setPages(v); setColour((c) => Math.min(c, v)); }} />
          <Stepper label="Colour pages" value={colour} min={0} max={pages} onChange={setColour} />
        </section>
      )}

      {step === 2 && (
        <section className="card">
          <h2>Print settings</h2>
          <Stepper label="Copies" value={copies} min={1} max={100} onChange={setCopies} />
          <Segmented label="Sides" value={sides} onChange={setSides}
            options={[['single', 'Single side'], ['duplex', 'Back-to-back']]} />
          <Segmented label="Paper" value={paper} onChange={setPaper} options={[['A4', 'A4'], ['A3', 'A3']]} />
          <Segmented label="Finish" value={finish} onChange={setFinish}
            options={[['none', 'None'], ['staple', 'Staple · Free'], ['spiral', `Spiral · ${formatRupees(rates.binding)}`], ['lamination', `Lamination · ${formatRupees(rates.lamination)}`]]} />
          <p className="note">B/W {formatRupees(rates.bw)}/page · Colour {formatRupees(rates.colour)}/page · Staple &amp; punching free</p>
        </section>
      )}

      {step === 3 && (
        <StationeryPicker items={catalogue} cart={cart} onSetQty={setQty}
          priceOf={variantPrice} inStockOf={variantInStock}
          stationeryTotal={stationeryTotal} grandTotal={total} />
      )}

      {step === 4 && (
        <section className="card review">
          <h2>Review</h2>
          <dl>
            <div><dt>Shop</dt><dd>{shop.name}</dd></div>
            <div><dt>Settings</dt><dd>{paper} · {sides === 'duplex' ? 'Back-to-back' : 'Single side'} · {finish === 'none' ? 'No finish' : finish[0].toUpperCase() + finish.slice(1)}</dd></div>
            {cartLines.map((l) => <div key={`${l.item.id}:${l.variant.id}`}><dt>{l.item.name}</dt><dd>{l.qty} × {l.variant.label} · {formatRupees(l.qty * l.price)}</dd></div>)}
            <div><dt>File</dt><dd>{file ? sanitizeFileName(file.name) : '—'}</dd></div>
            <div><dt>Print</dt><dd>{pages} pages · {colour} colour · {copies} {copies === 1 ? 'copy' : 'copies'}</dd></div>
            <div><dt>Print total</dt><dd>{formatRupees(price.total)}</dd></div>
            {stationeryTotal > 0 && <div><dt>Stationery</dt><dd>{formatRupees(stationeryTotal)}</dd></div>}
            <div className="review-total"><dt>Pay at pickup</dt><dd>{formatRupees(total)}</dd></div>
          </dl>
          {!open && <p className="note warn">Shop is closed now. Order will wait until it opens.</p>}
          {file && file.size > 650 * 1024 && <p className="note warn">Large file: shop may not receive it online. Carry the file on your phone at pickup.</p>}
          {!file && <p className="note warn">Add a file first to place this order.</p>}
          {total > 1000000 && <p className="note warn">Order is too large. Split it into smaller orders.</p>}
          <p className="note">Pay at the counter when you collect.</p>
        </section>
      )}

      {error && <p className="error" role="alert">{error}</p>}

      <div className="sticky-cta">
        {step > 1 && <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>Back</button>}
        {step < 4 ? (
          <button type="button" className="btn btn-gold grow" disabled={(step === 1 && !file) || scanning}
            onClick={() => setStep(step + 1)}>
            {scanning ? 'Reading file…' : step === 1 && !file ? 'Add a file first' : `Continue · ${formatRupees(total)}`}
          </button>
        ) : (
          <button type="button" className="btn btn-gold grow" disabled={busy || !file || total > 1000000} onClick={placeOrder}>
            {busy ? 'Placing…' : `Place order · ${formatRupees(total)}`}
          </button>
        )}
      </div>
    </div>
  );
}

export default function StudentApp({ tab, go }) {
  const [session, setLocalSession] = useState(getSession);
  const { orders, loading, error, reload, patchOrder } = useOrders();
  const [focusOrderId, setFocusOrderId] = useState(null);
  const [shopState, setShopState] = useState(getShopState);
  const [printStep, setPrintStep] = useState(1);
  useEffect(() => onSessionChange(() => { setShopState(getShopState()); setLocalSession(getSession()); }), []);

  const extras = getOrderExtras();
  const active = orders.filter((o) => o.status !== 'Collected' && o.status !== 'Cancelled');
  const homeActive = [...active].sort((a, b) => (a.status === 'Ready' ? 0 : 1) - (b.status === 'Ready' ? 0 : 1) || (a.createdAt || 0) - (b.createdAt || 0))[0];
  const readyCount = orders.filter((o) => o.status === 'Ready').length;
  const shop = CAMPUS_SHOP;

  if (!session || session.role !== 'student') {
    return <LoginScreen role="student" title="Student login" text="6-digit OTP on email. No password." icon="printer" go={go}
      onLogin={() => setLocalSession(getSession())} />;
  }

  const select = (id) => go(id === 'home' ? '#/app' : `#/app/${id}`);
  const openPrint = (step = 1) => { setPrintStep(step); select('print'); };
  const done = orders.filter((o) => o.status === 'Collected');
  const spent = done.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  return (
    <div className="app-shell">
      <AppBar title="Student" sub={shop.name} />
      <DesktopNav tabs={TABS} active={tab} onSelect={select} badges={{orders: readyCount}} />
      <main className="app-main">
        {error && <p className="error" role="alert">{error}</p>}

        {tab === 'home' && (
          <>
            <section className="home-head">
              <p className="home-greeting">Hello{session.name ? `, ${session.name.split(' ')[0]}` : ''}</p>
              <h1 className="page-title">Print without the queue.</h1>
              <button type="button" className="btn btn-gold" onClick={() => openPrint(1)}>
                Start printing <Icon name="arrow" size={18} />
              </button>
            </section>
            {active.length > 0 && (
              <section>
                <h2 className="section-title">Active order</h2>
                <OrderCard order={homeActive} extras={extras[homeActive.code]} onChanged={(id) => { patchOrder(id, { status: 'Cancelled' }); setFocusOrderId(id); }} />
              </section>
            )}
            <section className="card shop-summary">
              <div className="shop-card-head">
                <span className="shop-avatar"><Icon name="shop" /></span>
                <div><strong>{shop.name}</strong><small>{shop.location}</small></div>
                <span className={shopState.open ? 'open-pill' : 'open-pill closed'}>{shopState.open ? 'Open' : 'Closed'}</span>
              </div>
              <p className="order-meta">B/W {formatRupees(shopState.rates.bw)}/page · Colour {formatRupees(shopState.rates.colour)}/page · Binding {formatRupees(shopState.rates.binding)}</p>
              <button type="button" className="btn btn-dark btn-block" onClick={() => openPrint(1)}>Print here</button>
            </section>
            {active.length === 0 && done.length > 0 && (
              <section>
                <h2 className="section-title">Recent order</h2>
                <OrderCard order={done[0]} extras={extras[done[0].code]} />
              </section>
            )}
            <ServicesGrid rates={shopState.rates} onPick={() => openPrint(1)} />
            <div className="home-more">
              <FeaturesGrid />
              <ExamplePanel />
              <RatesList rates={shopState.rates} />
              <StationeryTeaser overrides={shopState.overrides} customItems={shopState.customItems} onPick={() => openPrint(3)} />
              <HowSteps />
              <FaqList />
            </div>
          </>
        )}

        {tab === 'print' && (
          <PrintFlow key={printStep} initialStep={printStep} shop={shop} rates={shopState.rates} open={shopState.open}
            onPlaced={() => { setFocusOrderId(null); reload(); select('orders'); }} />
        )}

        {tab === 'orders' && (
          <>
            <h1 className="page-title">Orders</h1>
            {loading && orders.length === 0
              ? <EmptyNote title="Loading orders…" />
              : orders.length === 0
              ? <EmptyNote title="No orders yet" text="Your first print will appear here, with live status and pickup OTP." />
              : orders.map((o) => <OrderCard key={o.id} order={o} extras={extras[o.code]} onChanged={(id) => { patchOrder(id, { status: 'Cancelled' }); setFocusOrderId(id); }} />)}
            {orders.length > 0 && <StatusTimeline current={(orders.find((o) => o.id === focusOrderId) || active[0] || orders[0])?.status} />}
            <HowSteps />
            <RatesList rates={shopState.rates} />
            <FaqList />
          </>
        )}

        {tab === 'profile' && (
          <>
            <h1 className="page-title">Profile</h1>
            <section className="card profile-card">
              <span className="profile-avatar">{(session.name || session.email || 'S').slice(0,1).toUpperCase()}</span>
              <div><strong>{session.name || 'Student'}</strong><small>{session.email || 'Not signed in (showing only)'}</small></div>
            </section>
            <section className="card menu-list">
              <button type="button" onClick={() => select('orders')}><Icon name="receipt" size={20} /> My orders</button>
              <button type="button" onClick={() => { setSession('vendor', session.email || '', session.name || '', session.uid || ''); go('#/partner'); }}><Icon name="shop" size={20} /> Switch to vendor</button>
              <button type="button" onClick={() => { signOutAuth(); clearSession(); go('#/'); }}><Icon name="logout" size={20} /> Log out</button>
            </section>
            <SummaryRows title="Your printing" note="Pay at pickup. Keep your OTP private until you reach the counter."
              rows={[['Active orders', String(active.length)], ['Ready to collect', String(readyCount)], ['Completed orders', String(done.length)], ['Paid at counter', formatRupees(spent)]]} />
            <section className="card shop-summary">
              <div className="shop-card-head">
                <span className="shop-avatar"><Icon name="shop" /></span>
                <div><strong>{shop.name}</strong><small>{shop.location}</small></div>
                <span className={shopState.open ? 'open-pill' : 'open-pill closed'}>{shopState.open ? 'Open' : 'Closed'}</span>
              </div>
              <p className="shop-hours">8:00 AM – 8:00 PM</p>
              <button type="button" className="btn btn-dark btn-block" onClick={() => openPrint(1)}>Print here</button>
            </section>
            <ServicesGrid rates={shopState.rates} onPick={() => openPrint(1)} />
            <FaqList />
            
          </>
        )}
      </main>
      <BottomNav tabs={TABS} active={tab} onSelect={select} badges={{ orders: readyCount }} />
    </div>
  );
}
