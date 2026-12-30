import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Home from './pages/Home.jsx';

// Inner pages load on demand: first paint (Home) no longer pays for the
// order form, PDF scanner or Shop Desk code.
const NewOrder = lazy(() => import('./pages/NewOrder.jsx'));
const Shops = lazy(() => import('./pages/Shops.jsx'));
const Track = lazy(() => import('./pages/Track.jsx'));
const Groups = lazy(() => import('./pages/Groups.jsx'));
const ShopDesk = lazy(() => import('./pages/ShopDesk.jsx'));

const pages = {
  home: Home,
  order: NewOrder,
  shops: Shops,
  track: Track,
  groups: Groups,
  desk: ShopDesk,
};

// Hash routes look like #/order or #/order?shop=<id>. Hash routing works on
// GitHub Pages with no server rewrites, and gives working Back/Forward and
// refresh-keeps-page behaviour.
const routeNames = {
  home: 'home',
  order: 'order',
  shops: 'shops',
  track: 'track',
  groups: 'groups',
  'shop-desk': 'desk',
  desk: 'desk',
};
const hashFor = {
  home: '#/home',
  order: '#/order',
  shops: '#/shops',
  track: '#/track',
  groups: '#/groups',
  desk: '#/shop-desk',
};

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  const view = routeNames[path] || 'home';
  return { view, params: new URLSearchParams(query) };
}

// Floating back-to-top button. Appears after scrolling down, sits above
// the mobile bottom nav, and returns with native smooth scrolling
// (instant for reduced-motion users).
function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let ticking = false;
    let current = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const next = window.scrollY > 640;
        if (next !== current) { current = next; setVisible(next); }
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toTop = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
  };

  return (
    <button
      type="button"
      className={visible ? 'back-to-top show' : 'back-to-top'}
      onClick={toTop}
      aria-label="Back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5m0 0-6 6m6-6 6 6" />
      </svg>
    </button>
  );
}

export default function App() {
  const [route, setRoute] = useState(parseHash);

  // Native scrolling everywhere: no scroll-hijacking library, so wheel,
  // trackpad and touch all move at the browser's own pace in both
  // directions with nothing repainting per scroll frame.
  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash());
      scrollToTop();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [scrollToTop]);

  // Light page-entry motion for inner pages via a CSS animation class.
  // Home runs its own hero entrance, so it is excluded here.
  useLayoutEffect(() => {
    if (route.view === 'home') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const main = document.querySelector('main');
    if (!main) return undefined;
    main.classList.add('page-enter');
    const timer = setTimeout(() => main.classList.remove('page-enter'), 500);
    return () => { clearTimeout(timer); main.classList.remove('page-enter'); };
  }, [route.view]);

  // Pages call setView('order') or setView('order', { shop: id }).
  const setView = useCallback((view, params) => {
    const base = hashFor[view] || '#/home';
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const next = base + query;
    if (window.location.hash === next) {
      setRoute(parseHash());
      scrollToTop();
    } else {
      window.location.hash = next; // triggers hashchange -> setRoute
    }
  }, [scrollToTop]);

  const Page = pages[route.view] || Home;

  return (
    <>
      <Header view={route.view} setView={setView} />
      {/* key resets the boundary when navigating, so one bad page cannot
          trap the user on the error screen. */}
      <ErrorBoundary key={route.view}>
        <Suspense fallback={<main className="section narrow"><p className="muted">Loading…</p></main>}>
          <Page setView={setView} routeParams={route.params} />
        </Suspense>
      </ErrorBoundary>
      <Footer setView={setView} />
      <BackToTop />
    </>
  );
}
