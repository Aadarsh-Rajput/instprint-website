// Recovery for stale lazy chunks after a deployment.
//
// GitHub Pages can briefly serve a cached index.html that points at chunk
// files from the previous build. Those hashed files no longer exist, so
// the first visit to a lazy page (Order, Groups, ...) fails with a
// dynamic-import error and a manual reload fixes it. Instead of showing
// "Something went wrong", we retry the import a couple of times (covers
// propagation delays), then reload the page once with a cache-busting
// query so the browser fetches the fresh index.html. A sessionStorage
// marker guarantees at most one automatic reload per chunk per session:
// if the fresh build still fails, the error boundary shows and there is
// no reload loop.

const MARKER_PREFIX = 'instprint:chunk-reload:';
const FRESH_PARAM = '_r';

const CHUNK_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /importing a module script failed/i,
  /loading chunk [\w-]+ failed/i,
  /chunkloaderror/i,
  /unable to preload css/i,
  /failed to load module script/i,
  /expected a javascript(-or-wasm)? module script/i,
];

export function isChunkLoadError(error) {
  if (!error) return false;
  if (error.name === 'ChunkLoadError') return true;
  const message = String(error.message || error);
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

function defaultStorage() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

// Reload once (per key, per session) to a cache-busted URL that keeps the
// hash route, so the user lands back on the same page with fresh assets.
// Returns true when a reload was triggered.
export function reloadForFreshBuild(key = 'app', deps = {}) {
  const storage = deps.storage !== undefined ? deps.storage : defaultStorage();
  const location = deps.location || window.location;
  const marker = MARKER_PREFIX + key;
  try {
    if (storage?.getItem(marker)) return false;
    storage?.setItem(marker, String(Date.now()));
  } catch {
    // Storage unavailable (private mode): still reload once for this
    // error; the in-memory guard below prevents a tight loop.
    if (reloadForFreshBuild.attempted?.has(key)) return false;
    (reloadForFreshBuild.attempted ??= new Set()).add(key);
  }
  const url = new URL(location.href);
  url.searchParams.set(FRESH_PARAM, String(Date.now()));
  location.replace(url.toString());
  return true;
}

// Manual reload from the error screen: always allowed, clears the
// one-shot marker so a later deployment can auto-recover again.
export function forceFreshReload(key = 'app', deps = {}) {
  const storage = deps.storage !== undefined ? deps.storage : defaultStorage();
  const location = deps.location || window.location;
  try {
    storage?.removeItem(MARKER_PREFIX + key);
  } catch { /* ignore */ }
  reloadForFreshBuild.attempted?.delete(key);
  const url = new URL(location.href);
  url.searchParams.set(FRESH_PARAM, String(Date.now()));
  location.replace(url.toString());
}

// A chunk that loads fine proves the current build is consistent, so the
// one-shot marker can be cleared: the next deployment gets its own
// single automatic recovery.
export function clearChunkReloadMarker(key = 'app', deps = {}) {
  const storage = deps.storage !== undefined ? deps.storage : defaultStorage();
  try {
    storage?.removeItem(MARKER_PREFIX + key);
  } catch { /* ignore */ }
  reloadForFreshBuild.attempted?.delete(key);
}

// Remove the cache-busting query after a recovery/update reload so
// shared or bookmarked URLs stay clean — including the old ?v= links
// that used to be handed out per deploy. Hash route is preserved.
export function cleanFreshParam(deps = {}) {
  const location = deps.location || window.location;
  const history = deps.history || window.history;
  const url = new URL(location.href);
  if (!url.searchParams.has(FRESH_PARAM) && !url.searchParams.has('v')) return false;
  url.searchParams.delete(FRESH_PARAM);
  url.searchParams.delete('v');
  history.replaceState(null, '', url.toString());
  return true;
}

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// Import with retries for chunk errors only. Non-chunk errors (real bugs)
// throw immediately. After retries are exhausted on a chunk error, reload
// once for a fresh build and keep the promise pending while the page
// navigates away, so React never flashes the error boundary. If a reload
// already happened this session, rethrow so the boundary can show a
// manual recovery instead of looping.
export async function importWithRetry(factory, key = 'app', deps = {}) {
  const retries = deps.retries ?? 2;
  const delayMs = deps.delayMs ?? 400;
  const wait = deps.wait || sleep;
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const mod = await factory();
      clearChunkReloadMarker(key, deps);
      return mod;
    } catch (error) {
      lastError = error;
      if (!isChunkLoadError(error)) throw error;
      if (attempt < retries) await wait(delayMs * (attempt + 1));
    }
  }
  // In-page imports (PDF scanner, Firebase) pass allowReload: false —
  // reloading there would throw away a half-filled order form, so the
  // caller handles the failure in place instead.
  if (deps.allowReload !== false && reloadForFreshBuild(key, deps)) {
    return new Promise(() => {}); // page is reloading; never settle
  }
  throw lastError;
}

// Vite fires `vite:preloadError` when a dynamically imported chunk (or its
// CSS) fails to preload. Recover the same way: one fresh reload, no loop.
export function installPreloadErrorRecovery(deps = {}) {
  const target = deps.target || window;
  const handler = (event) => {
    if (reloadForFreshBuild('preload', deps)) event.preventDefault();
  };
  target.addEventListener('vite:preloadError', handler);
  return () => target.removeEventListener('vite:preloadError', handler);
}
