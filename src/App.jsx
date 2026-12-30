import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Home from './pages/Home.jsx';
import NewOrder from './pages/NewOrder.jsx';
import Shops from './pages/Shops.jsx';
import Track from './pages/Track.jsx';
import Groups from './pages/Groups.jsx';
import ShopDesk from './pages/ShopDesk.jsx';

gsap.registerPlugin(ScrollTrigger);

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

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const lenisRef = useRef(null);

  const scrollToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true, force: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, []);

  // Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger and
  // the scroll position stay perfectly in sync. Skipped entirely for
  // reduced-motion users (native scroll). syncTouch stays off so mobile
  // keeps its native touch feel; only wheel/trackpad scrolling is eased.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let lenis;
    try {
      lenis = new Lenis({ duration: 1.05, smoothWheel: true, syncTouch: false });
    } catch {
      return undefined; // native scroll fallback
    }
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash());
      scrollToTop();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [scrollToTop]);

  // Light page-entry motion for inner pages. Home runs its own richer
  // GSAP timeline, so it is excluded here.
  useEffect(() => {
    if (route.view === 'home') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const main = document.querySelector('main');
    if (!main) return undefined;
    const tween = gsap.fromTo(
      main,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' },
    );
    return () => tween.kill();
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
        <Page setView={setView} routeParams={route.params} />
      </ErrorBoundary>
      <Footer setView={setView} />
    </>
  );
}
