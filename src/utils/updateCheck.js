// Auto-update for the one permanent link.
//
// Why "nothing changed" kept happening: GitHub Pages serves index.html
// with a cache lifetime (and iOS Safari keeps the open tab / bfcache
// copy), so the permanent URL can keep loading the previous build's
// hashed assets long after a deploy. The old workaround was handing
// out ?v=... links, which the user rightly rejected.
//
// Fix: every build is stamped with a version (commit SHA in CI, see
// vite.config.js). The same stamp is baked into the JS bundle
// (__BUILD_VERSION__), a <meta name="instprint-build"> tag, and a
// dist/version.json file. On load, on returning to the tab
// (pageshow / visibility / focus), on route change, and every two
// minutes, we fetch version.json with cache:'no-store' plus a
// cache-busting query on that file only. If the deployed version
// differs from the running bundle, we reload ONCE to a URL carrying
// _r=<version> (cleanFreshParam strips it on boot, so the address bar
// returns to the clean permanent link). A sessionStorage marker keyed
// by the target version guarantees no reload loop if the CDN is still
// propagating: the next deploy has a new version and gets its own
// single reload.
//
// Safety: never reload while the user is mid-task — a focused field
// (typing name/email/OTP/price), the Print flow (file + settings in
// memory), or an open dialog/sheet defers the update. The check
// re-runs on route change / refocus / interval, so it lands as soon
// as it is safe.

export const BUILD_VERSION = typeof __BUILD_VERSION__ !== 'undefined'
  ? __BUILD_VERSION__
  : 'dev';

const MARKER_KEY = 'instprint:update-reload';
const CHECK_INTERVAL_MS = 120_000;

export function isSafeToReload({ activeTag = '', activeEditable = false, hash = '', hasDialog = false } = {}) {
  if (hasDialog) return false;
  if (activeEditable) return false;
  if (/INPUT|TEXTAREA|SELECT/.test(activeTag || '')) return false;
  // Print flow holds the chosen file + settings only in memory.
  if (/#\/app\/print\b/.test(hash || '')) return false;
  return true;
}

function defaultStorage() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

// One check. Returns 'current' | 'reloading' | 'deferred' |
// 'already-tried' | 'error'. Never throws: a failed check (offline,
// version.json missing on an old deploy) must not break the page.
export async function checkForUpdate(deps = {}) {
  const current = deps.currentVersion ?? BUILD_VERSION;
  if (!current || current === 'dev') return 'current';
  const fetchFn = deps.fetchFn || ((...args) => fetch(...args));
  const storage = deps.storage !== undefined ? deps.storage : defaultStorage();
  const location = deps.location || window.location;
  const doc = deps.document || document;
  const now = deps.now || Date.now;
  const base = deps.baseUrl ?? (typeof import.meta !== 'undefined' ? import.meta.env?.BASE_URL : undefined) ?? '/';

  let remote;
  try {
    const res = await fetchFn(`${base}version.json?check=${now()}`, { cache: 'no-store' });
    if (!res?.ok) return 'error';
    const data = await res.json();
    remote = typeof data?.version === 'string' ? data.version : '';
  } catch {
    return 'error';
  }
  if (!remote) return 'error';

  if (remote === current) {
    try { storage?.removeItem(MARKER_KEY); } catch { /* ignore */ }
    return 'current';
  }

  // A newer build is deployed. Reload once per target version.
  try {
    if (storage?.getItem(MARKER_KEY) === remote) return 'already-tried';
  } catch { /* storage unavailable: fall through, in-memory guard below */ }
  if (checkForUpdate.attempted === remote) return 'already-tried';

  const active = doc?.activeElement;
  const safe = isSafeToReload({
    activeTag: active?.tagName || '',
    activeEditable: Boolean(active?.isContentEditable),
    hash: location.hash || '',
    hasDialog: Boolean(doc?.querySelector?.('dialog[open], .sheet-backdrop, [role="dialog"]')),
  });
  if (!safe) return 'deferred';

  checkForUpdate.attempted = remote;
  try { storage?.setItem(MARKER_KEY, remote); } catch { /* ignore */ }
  const url = new URL(location.href);
  url.searchParams.delete('v'); // retire old ?v= cache-bust links
  url.searchParams.set('_r', remote);
  location.replace(url.toString());
  return 'reloading';
}

// Install the listeners. Returns a cleanup function.
export function installUpdateCheck(deps = {}) {
  const win = deps.window || window;
  const doc = deps.document || document;
  const run = () => { checkForUpdate(deps).catch(() => {}); };

  run(); // on load: catches a stale cached index immediately
  const onPageShow = () => run(); // bfcache restore on iOS back/forward
  const onVisible = () => { if (doc.visibilityState === 'visible') run(); };
  const onFocus = () => run();
  const onHash = () => run(); // deferred update lands after leaving Print
  win.addEventListener('pageshow', onPageShow);
  win.addEventListener('focus', onFocus);
  win.addEventListener('hashchange', onHash);
  doc.addEventListener('visibilitychange', onVisible);
  const timer = win.setInterval(run, deps.intervalMs ?? CHECK_INTERVAL_MS);

  return () => {
    win.removeEventListener('pageshow', onPageShow);
    win.removeEventListener('focus', onFocus);
    win.removeEventListener('hashchange', onHash);
    doc.removeEventListener('visibilitychange', onVisible);
    win.clearInterval(timer);
  };
}
