import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeOrder, ordersSignature } from '../src/utils/orders.js';

test('normalizeOrder: partial/old order renders safely', () => {
  const o = normalizeOrder({ id: 'x', code: 'IP-FBTEST', total: '12' });
  assert.equal(o.status, 'Placed');
  assert.equal(o.pages, 0);
  assert.equal(o.copies, 1);
  assert.equal(o.paper, 'A4');
  assert.equal(o.total, 12);
  assert.equal(normalizeOrder(null), null);
  assert.equal(normalizeOrder({ status: 'Weird', pages: 5, colourPages: 99 }).colourPages, 5);
});

test('ordersSignature: changes on status, ignores file bytes', () => {
  const base = [{ id: '1', code: 'IP-1', status: 'Placed', total: 24, fileDataUrl: 'data:a'.repeat(1000) }];
  const same = [{ ...base[0], fileDataUrl: 'data:b'.repeat(1000) }];
  const moved = [{ ...base[0], status: 'Ready' }];
  assert.equal(ordersSignature(base), ordersSignature(same));
  assert.notEqual(ordersSignature(base), ordersSignature(moved));
});

test('PrintFlow: cartLines declared before price useMemo (TDZ crash regression)', () => {
  const src = readFileSync(new URL('../src/pages/StudentApp.jsx', import.meta.url), 'utf8');
  const cartAt = src.indexOf('const cartLines');
  const priceAt = src.indexOf('const price = useMemo');
  assert.ok(cartAt > -1 && priceAt > -1 && cartAt < priceAt,
    'cartLines must be initialized before price reads punch from it');
});
