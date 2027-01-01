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
import { completeEmailLogin, isEmailLoginReturn } from './services/auth.js';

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
  const [authNote, setAuthNote] = useState('');
  const [needEmail, setNeedEmail] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const finishLogin = useCallback(async (email = '') => {
    try {
      const result = await completeEmailLogin(email);
      if (result.needsEmail) { setNeedEmail(true); setAuthNote('Enter the same email ID to finish login.'); return; }
      setNeedEmail(false); setAuthNote(`Signed in as ${result.email}`);
    } catch (err) { setAuthNote(err.message); }
  }, []);
  useEffect(() => { if (isEmailLoginReturn()) finishLogin(); }, [finishLogin]);
  const [splash, setSplash] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => { if (!splash) return undefined; const id = setTimeout(() => setSplash(false), 850); return () => clearTimeout(id); }, [splash]);

  useEffect(() => {
    const isField = (el) => el && /INPUT|TEXTAREA|SELECT/.test(el.tagName);
    const onIn = (e) => { if (isField(e.target)) document.body.classList.add('keyboard-open'); };
    const onOut = () => setTimeout(() => { if (!isField(document.activeElement)) document.body.classList.remove('keyboard-open'); }, 50);
    const vv = window.visualViewport;
    const onResize = () => { if (vv && window.innerHeight - vv.height > 150) document.body.classList.add('keyboard-open'); else if (!isField(document.activeElement)) document.body.classList.remove('keyboard-open'); };
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    vv?.addEventListener('resize', onResize);
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut); vv?.removeEventListener('resize', onResize); document.body.classList.remove('keyboard-open'); };
  }, []);

  const go = useCallback((hash) => {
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
      {splash && <div className="logo-splash" aria-hidden="true"><Logo className="logo splash-logo" /></div>}
      <a className="skip-link" href="#main">Skip to content</a>
      <ErrorBoundary key={`${route.surface}-${route.tab}`}>
        <Suspense fallback={<main className="section narrow"><Loading label="Loading…" /></main>}>
          <div id="main">
            {route.surface === 'public' && <PublicHome go={go} />}
            {route.surface === 'student' && <StudentApp tab={route.tab} go={go} />}
            {route.surface === 'partner' && <PartnerApp tab={route.tab} go={go} />}
          </div>
        </Suspense>
      </ErrorBoundary>
      {authNote && (
        <div className="auth-note" role="status">
          <span>{authNote}</span>
          {needEmail && (<>
            <input type="email" inputMode="email" autoComplete="email" placeholder="name@gmail.com"
              aria-label="Confirm email ID" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} />
            <button type="button" className="btn primary" onClick={() => finishLogin(confirmEmail)}>Finish login</button>
          </>)}
          <button type="button" className="text-btn" aria-label="Dismiss" onClick={() => setAuthNote('')}>✕</button>
        </div>
      )}
      <ToastHost />
    </>
  );
}
