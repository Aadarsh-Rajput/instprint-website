import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeCatalogue, sanitizeCustomItems } from '../src/data/catalogue.js';

test('vendor-added item becomes a new student card', () => {
  const items = mergeCatalogue([{ id: 'v-1', name: 'Glue stick', label: 'Fevicol · 15 g', price: 25, inStock: true }]);
  const glue = items.find((i) => i.name === 'Glue stick');
  assert.ok(glue);
  assert.equal(glue.variants[0].label, 'Fevicol · 15 g');
  assert.equal(glue.variants[0].price, 25);
  assert.equal(glue.variants[0].customEntryId, 'v-1');
});

test('same name adds a brand option under the existing item', () => {
  const items = mergeCatalogue([{ id: 'v-2', name: 'pen', label: 'Pilot V5', price: 60, inStock: false }]);
  const pen = items.find((i) => i.id === 'pen');
  assert.equal(items.filter((i) => i.name.toLowerCase() === 'pen').length, 1);
  const pilot = pen.variants.find((v) => v.label === 'Pilot V5');
  assert.equal(pilot.price, 60);
  assert.equal(pilot.inStock, false);
});

test('sanitize drops junk, clamps price, dedupes ids', () => {
  const clean = sanitizeCustomItems([
    { id: 'v-3', name: '  Tape  ', label: 'Cello tape', price: 9999999, inStock: true },
    { id: 'v-3', name: 'Tape', label: 'Duplicate', price: 10 },
    { id: 'bad id!', name: 'X', label: 'Y', price: 10 },
    { id: 'v-4', name: '', label: 'Y', price: 10 },
    null, 'junk',
  ]);
  assert.equal(clean.length, 1);
  assert.equal(clean[0].name, 'Tape');
  assert.equal(clean[0].price, 100000);
  assert.deepEqual(sanitizeCustomItems(undefined), []);
});
