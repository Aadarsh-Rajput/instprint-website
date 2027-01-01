import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkForUpdate, isSafeToReload } from '../src/utils/updateCheck.js';

function fakeEnv({ remote = 'abc123', hash = '#/', activeTag = 'BODY' } = {}) {
  const data = new Map();
  const replaced = [];
  const fetched = [];
  return {
    replaced,
    fetched,
    deps: {
      currentVersion: 'old999',
      baseUrl: '/instprint-website/',
      now: () => 1700000000000,
      fetchFn: async (url, opts) => {
        fetched.push([url, opts]);
        return { ok: true, json: async () => ({ version: remote }) };
      },
      storage: {
        getItem: (k) => data.get(k) ?? null,
        setItem: (k, v) => data.set(k, v),
        removeItem: (k) => data.delete(k),
      },
      location: {
        href: `https://example.github.io/instprint-website/?v=otp5${hash}`,
        hash,
        replace: (url) => replaced.push(url),
      },
      document: {
        activeElement: { tagName: activeTag, isContentEditable: false },
        querySelector: () => null,
      },
    },
  };
}

test('newer deployed version reloads once, clean permanent link after boot', async () => {
  const { deps, replaced, fetched } = fakeEnv();
  assert.equal(await checkForUpdate(deps), 'reloading');
  assert.equal(replaced.length, 1);
  const url = new URL(replaced[0]);
  assert.equal(url.searchParams.get('_r'), 'abc123');
  assert.equal(url.searchParams.has('v'), false); // old ?v= link retired
  assert.equal(url.hash, '#/');
  // version.json is fetched uncached, cache-bust on that file only
  assert.match(fetched[0][0], /\/instprint-website\/version\.json\?check=/);
  assert.equal(fetched[0][1].cache, 'no-store');
  // Second check for the same version does not loop (CDN propagating)
  assert.equal(await checkForUpdate(deps), 'already-tried');
  assert.equal(replaced.length, 1);
});

test('same version is current and clears the marker', async () => {
  const { deps, replaced } = fakeEnv({ remote: 'old999' });
  deps.storage.setItem('instprint:update-reload', 'abc123');
  assert.equal(await checkForUpdate(deps), 'current');
  assert.equal(deps.storage.getItem('instprint:update-reload'), null);
  assert.equal(replaced.length, 0);
});

test('never reloads mid-typing or mid-Print; defers instead', async () => {
  const typing = fakeEnv({ remote: 'def456', activeTag: 'INPUT' });
  assert.equal(await checkForUpdate(typing.deps), 'deferred');
  assert.equal(typing.replaced.length, 0);

  const printing = fakeEnv({ remote: 'ghi789', hash: '#/app/print' });
  assert.equal(await checkForUpdate(printing.deps), 'deferred');
  assert.equal(printing.replaced.length, 0);

  assert.equal(isSafeToReload({ activeTag: 'TEXTAREA' }), false);
  assert.equal(isSafeToReload({ activeTag: 'BODY', hash: '#/app/orders' }), true);
  assert.equal(isSafeToReload({ hasDialog: true }), false);
});

test('failed or missing version check never breaks the page', async () => {
  const { deps, replaced } = fakeEnv();
  deps.fetchFn = async () => { throw new Error('offline'); };
  assert.equal(await checkForUpdate(deps), 'error');
  deps.fetchFn = async () => ({ ok: false, json: async () => ({}) });
  assert.equal(await checkForUpdate(deps), 'error');
  assert.equal(replaced.length, 0);
});
