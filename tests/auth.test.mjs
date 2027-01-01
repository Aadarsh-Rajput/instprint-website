import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEmail } from '../src/utils/validate.js';
test('email validation', () => {
  assert.equal(normalizeEmail('  Name@Gmail.COM '), 'name@gmail.com');
  assert.equal(normalizeEmail('not-an-email'), '');
  assert.equal(normalizeEmail('a@b'), '');
  assert.equal(normalizeEmail('a b@c.com'), '');
  assert.equal(normalizeEmail(''), '');
});
