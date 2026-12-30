import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculatePrice, formatRupees, makeOtp, makeOrderCode, makeGroupCode } from '../src/utils/pricing.js';
import { normalizeIndianMobile, isValidIndianMobile } from '../src/utils/validate.js';

const RATES = { bw: 2, colour: 10, binding: 40, lamination: 30, staple: 5 };

test('price: mixed B/W + colour + binding, one copy', () => {
  const p = calculatePrice({ pages: 40, colourPages: 3, copies: 1, options: { binding: true }, rates: RATES });
  assert.equal(p.bwPages, 37);
  assert.equal(p.colourPages, 3);
  assert.equal(p.total, 37 * 2 + 3 * 10 + 40); // 144
});

test('price: colour pages clamp to total pages', () => {
  const p = calculatePrice({ pages: 5, colourPages: 10, copies: 1, rates: RATES });
  assert.equal(p.colourPages, 5);
  assert.equal(p.bwPages, 0);
  assert.equal(p.total, 50);
});

test('price: copies multiply, copies below 1 clamp to 1', () => {
  assert.equal(calculatePrice({ pages: 10, colourPages: 0, copies: 3, rates: RATES }).total, 60);
  assert.equal(calculatePrice({ pages: 10, colourPages: 0, copies: 0, rates: RATES }).total, 20);
});

test('price: bad input never charges impossible amounts', () => {
  const p = calculatePrice({ pages: 'abc', colourPages: -4, copies: NaN, rates: RATES });
  assert.equal(p.pages, 0);
  assert.equal(p.total, 0);
  assert.equal(calculatePrice({ pages: 10, colourPages: 2, copies: 1, rates: {} }).total, 0);
});

test('price: finishing options are flat add-ons per copy', () => {
  const p = calculatePrice({
    pages: 1, colourPages: 1, copies: 2,
    options: { binding: true, lamination: true, staple: true }, rates: RATES,
  });
  assert.equal(p.perCopy, 10 + 40 + 30 + 5);
  assert.equal(p.total, 170);
});

test('formatRupees uses Indian grouping', () => {
  assert.equal(formatRupees(144), '₹144');
  assert.equal(formatRupees(123456), '₹1,23,456');
  assert.equal(formatRupees('nope'), '₹0');
});

test('codes and OTP have the right shape', () => {
  assert.match(makeOtp(), /^\d{4}$/);
  assert.match(makeOrderCode(), /^IP-[A-Z2-9]{5}$/);
  assert.match(makeGroupCode(), /^[A-Z2-9]{6}$/);
});

test('phone: accepts 10-digit, +91, 91 and 0 prefixes', () => {
  assert.equal(normalizeIndianMobile('98765 43210'), '9876543210');
  assert.equal(normalizeIndianMobile('+91 98765-43210'), '9876543210');
  assert.equal(normalizeIndianMobile('919876543210'), '9876543210');
  assert.equal(normalizeIndianMobile('09876543210'), '9876543210');
  assert.equal(isValidIndianMobile('6123456789'), true);
});

test('phone: rejects invalid numbers', () => {
  for (const bad of ['', null, undefined, '12345', '5876543210', '98765432101', 'abcdefghij', '+1 9876543210']) {
    assert.equal(normalizeIndianMobile(bad), '', String(bad));
  }
});
