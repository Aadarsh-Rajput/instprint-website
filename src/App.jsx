// Restructured surfaces (hash routes, GitHub Pages safe):
//   #/                  public home — promise + student/vendor doors
//   #/app[/print|orders|profile]     student app
//   #/partner[/items|money|shop]     vendor app
// Legacy routes redirect into the new structure so old links keep working.
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Loading from './components/Loading.jsx';
import ToastHost from './components/Toast.jsx';
import Logo from './components/Logo.jsx';
import PublicHome from './pages/PublicHome.jsx';
import { importWithRetry } from './utils/chunkRecovery.js';

const StudentApp = lazy(() => importWithRetry(() => import('./pages/StudentApp.jsx'), 'student'));
const PartnerApp = lazy(() => importWithRetry(() => import('./pages/PartnerApp.jsx'), 'partner'));

const LEGACY = {
  home: '#/', order: '#/app/print', shops: '#/app', track: '#/app/orders',
  groups: '#/app', 'shop-desk': '#/partner', desk: '#/partner',
};
const STUDENT_TABS = ['home', 'print', 'orders', 'profile'];
const PARTNER_TABS = ['queue', 'items', 'money', 'shop'];

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'app') {
    return { surface: 'student', tab: STUDENT_TABS.includes(parts[1]) ? parts[1] : 'home' };
  }
  if (parts[0] === 'partner') {
    return { surface: 'partner', tab: PARTNER_TABS.includes(parts[1]) ? parts[1] : 'queue' };
  }
  if (parts.length && LEGACY[parts[0]]) return { redirect: LEGACY[parts[0]] };
  return { surface: 'public', tab: 'home' };
}

const TITLES = {
  public: 'InstPrint — From PDF to paper. Fast.',
  student: 'Student · InstPrint',
  partner: 'Vendor · InstPrint',
};

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [splash, setSplash] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => { if (!splash) return undefined; const id = setTimeout(() => setSplash(false), 850); return () => clearTimeout(id); }, [splash]);

  useEffect(() => {
    const isField = (el) => el && /INPUT|TEXTAREA|SELECT/.test(el.tagName);
    const onIn = (e) => {
      if (!isField(e.target)) return;
      document.body.classList.add('keyboard-open');
      // Keep the focused field clear of the keyboard + bottom nav.
      const el = e.target;
      setTimeout(() => {
        if (document.activeElement === el && el.closest('.app-main')) {
          el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }, 350);
    };
    const onOut = () => setTimeout(() => { if (!isField(document.activeElement)) document.body.classList.remove('keyboard-open'); }, 50);
    const vv = window.visualViewport;
    // iOS shrinks innerHeight with the keyboard too, so a small diff must
    // NOT clear the class while a field is focused (that left the bottom
    // nav floating over the keyboard in vendor Items).
    const onResize = () => {
      if (vv && window.innerHeight - vv.height > 150) document.body.classList.add('keyboard-open');
      else if (!isField(document.activeElement)) document.body.classList.remove('keyboard-open');
    };
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    vv?.addEventListener('resize', onResize);
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut); vv?.removeEventListener('resize', onResize); document.body.classList.remove('keyboard-open'); };
  }, []);

  const go = useCallback((hash) => {
    document.body.classList.remove('keyboard-open');
    if (window.location.hash === hash) {
      setRoute(parseHash());
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      window.location.hash = hash;
    }
  }, []);

  useEffect(() => {
    const onChange = () => {
      const next = parseHash();
      if (next.redirect) { window.location.replace(next.redirect); return; }
      // Login navigates while the OTP input is still focused; removing
      // that input does not reliably fire focusout on iOS, so the
      // keyboard-open class stuck and hid the bottom nav after login.
      document.body.classList.remove('keyboard-open');
      if (document.activeElement && !document.activeElement.isConnected) document.activeElement.blur?.();
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    if (route.redirect) window.location.replace(route.redirect);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { document.title = TITLES[route.surface] || TITLES.public; }, [route.surface]);

  return (
    <>
      {splash && <div className="logo-splash" aria-hidden="true"><div className="splash-inner"><Logo className="logo splash-logo" /><span className="splash-bar"><span /></span></div></div>}
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus?.(); document.getElementById('main')?.scrollIntoView(); }}>Skip to content</a>
      <ErrorBoundary key={`${route.surface}-${route.tab}`}>
        <Suspense fallback={<main className="section narrow"><Loading label="Loading…" /></main>}>
          <div id="main" tabIndex={-1}>
            {route.surface === 'public' && <PublicHome go={go} />}
            {route.surface === 'student' && <StudentApp tab={route.tab} go={go} />}
            {route.surface === 'partner' && <PartnerApp tab={route.tab} go={go} />}
          </div>
        </Suspense>
      </ErrorBoundary>
      <ToastHost />
    </>
  );
}
