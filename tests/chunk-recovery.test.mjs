import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanFreshParam, forceFreshReload, importWithRetry, isChunkLoadError,
  reloadForFreshBuild,
} from '../src/utils/chunkRecovery.js';

function fakeEnv(href = 'https://example.github.io/instprint-website/#/order') {
  const data = new Map();
  const replaced = [];
  return {
    replaced,
    deps: {
      storage: {
        getItem: (k) => data.get(k) ?? null,
        setItem: (k, v) => data.set(k, v),
        removeItem: (k) => data.delete(k),
      },
      location: { href, replace: (url) => replaced.push(url) },
      wait: async () => {},
    },
  };
}

const chunkError = () => new TypeError(
  'Failed to fetch dynamically imported module: https://example.github.io/assets/Groups-abc.js',
);

test('chunk errors are recognised, real bugs are not', () => {
  assert.equal(isChunkLoadError(chunkError()), true);
  assert.equal(isChunkLoadError(new Error('Importing a module script failed.')), true);
  assert.equal(isChunkLoadError(new Error('Loading chunk 42 failed.')), true);
  const named = new Error('boom'); named.name = 'ChunkLoadError';
  assert.equal(isChunkLoadError(named), true);
  assert.equal(isChunkLoadError(new Error('Cannot read properties of undefined')), false);
  assert.equal(isChunkLoadError(null), false);
});

test('import retries a stale chunk and succeeds without reload', async () => {
  const { deps, replaced } = fakeEnv();
  let calls = 0;
  const mod = await importWithRetry(async () => {
    calls += 1;
    if (calls < 3) throw chunkError();
    return { ok: true };
  }, 'groups', deps);
  assert.deepEqual(mod, { ok: true });
  assert.equal(calls, 3);
  assert.equal(replaced.length, 0);
});

test('persistent chunk failure reloads once, cache-busted, hash kept', async () => {
  const { deps, replaced } = fakeEnv();
  const pending = importWithRetry(async () => { throw chunkError(); }, 'order', deps);
  // The promise stays pending while the page navigates away.
  const settled = await Promise.race([
    pending.then(() => 'settled', () => 'settled'),
    new Promise((resolve) => { setTimeout(() => resolve('pending'), 50); }),
  ]);
  assert.equal(settled, 'pending');
  assert.equal(replaced.length, 1);
  const url = new URL(replaced[0]);
  assert.ok(url.searchParams.has('_r'));
  assert.equal(url.hash, '#/order');
});

test('second failure in same session does not loop', async () => {
  const { deps, replaced } = fakeEnv();
  assert.equal(reloadForFreshBuild('groups', deps), true);
  assert.equal(reloadForFreshBuild('groups', deps), false);
  assert.equal(replaced.length, 1);
  await assert.rejects(
    importWithRetry(async () => { throw chunkError(); }, 'groups', deps),
    /Failed to fetch dynamically imported module/,
  );
  assert.equal(replaced.length, 1);
});

test('allowReload false never reloads (mid-order imports)', async () => {
  const { deps, replaced } = fakeEnv();
  await assert.rejects(
    importWithRetry(async () => { throw chunkError(); }, 'pdf-scan',
      { ...deps, allowReload: false }),
    /Failed to fetch dynamically imported module/,
  );
  assert.equal(replaced.length, 0);
});

test('non-chunk errors throw immediately, no retry', async () => {
  const { deps } = fakeEnv();
  let calls = 0;
  await assert.rejects(
    importWithRetry(async () => { calls += 1; throw new Error('real bug'); }, 'order', deps),
    /real bug/,
  );
  assert.equal(calls, 1);
});

test('manual reload clears the guard; fresh param is cleaned', () => {
  const { deps, replaced } = fakeEnv();
  assert.equal(reloadForFreshBuild('boundary', deps), true);
  forceFreshReload('boundary', deps);
  assert.equal(replaced.length, 2);
  assert.equal(reloadForFreshBuild('boundary', deps), true);

  let cleaned = null;
  const did = cleanFreshParam({
    location: { href: 'https://example.github.io/instprint-website/?_r=123#/groups' },
    history: { replaceState: (_s, _t, url) => { cleaned = url; } },
  });
  assert.equal(did, true);
  assert.equal(cleaned, 'https://example.github.io/instprint-website/#/groups');
});
