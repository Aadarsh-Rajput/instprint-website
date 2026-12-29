import { useCallback, useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Home from './pages/Home.jsx';
import NewOrder from './pages/NewOrder.jsx';
import Shops from './pages/Shops.jsx';
import Track from './pages/Track.jsx';
import Groups from './pages/Groups.jsx';
import ShopDesk from './pages/ShopDesk.jsx';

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

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Pages call setView('order') or setView('order', { shop: id }).
  const setView = useCallback((view, params) => {
    const base = hashFor[view] || '#/home';
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const next = base + query;
    if (window.location.hash === next) {
      setRoute(parseHash());
      window.scrollTo({ top: 0 });
    } else {
      window.location.hash = next; // triggers hashchange -> setRoute
    }
  }, []);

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
