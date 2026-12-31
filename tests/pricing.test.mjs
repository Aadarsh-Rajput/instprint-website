import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculatePrice, formatRupees, makeOtp, makeOrderCode, makeGroupCode } from '../src/utils/pricing.js';
import { normalizeIndianMobile, isValidIndianMobile } from '../src/utils/validate.js';
import {
  attemptLock, clearAttempts, hashPin, isSafeDownloadUrl, maskPhone,
  recordFailedAttempt, sanitizeFileName, validateUploadFile, verifyShopPin,
} from '../src/utils/security.js';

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
  assert.match(makeOtp(), /^\d{6}$/);
  assert.match(makeOrderCode(), /^IP-[A-Z2-9]{8}$/);
  assert.match(makeGroupCode(), /^[A-Z2-9]{8}$/);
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


test('security: shop PIN is stored hashed and verifies', async () => {
  const stored = await hashPin('1234');
  assert.match(stored.pinHash, /^[0-9a-f]{64}$/);
  assert.match(stored.pinSalt, /^[0-9a-f]{32}$/);
  assert.equal(await verifyShopPin(stored, '1234'), true);
  assert.equal(await verifyShopPin(stored, '9999'), false);
  // Legacy plain-PIN shops still unlock during migration.
  assert.equal(await verifyShopPin({ pin: '1234' }, '1234'), true);
});

test('security: five failed tries lock for five minutes', () => {
  const data = new Map();
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
  const now = 1_000_000;
  for (let i = 0; i < 4; i += 1) {
    assert.equal(recordFailedAttempt('k', storage, now).locked, false);
  }
  assert.equal(recordFailedAttempt('k', storage, now).locked, true);
  assert.equal(attemptLock('k', storage, now + 1000).locked, true);
  assert.equal(attemptLock('k', storage, now + 5 * 60 * 1000 + 1).locked, false);
  clearAttempts('k', storage);
  assert.equal(attemptLock('k', storage, now).attemptsLeft, 5);
});

test('security: upload types, filenames, downloads and phone masking', () => {
  assert.equal(validateUploadFile({ name: 'a.pdf', type: 'application/pdf', size: 10 }).ok, true);
  assert.equal(validateUploadFile({ name: 'a.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 10 }).ok, true);
  assert.equal(validateUploadFile({ name: 'a.svg', type: 'image/svg+xml', size: 10 }).ok, false);
  assert.equal(validateUploadFile({ name: 'a.pdf', type: 'text/html', size: 10 }).ok, false);
  assert.equal(validateUploadFile({ name: 'a.exe', type: 'application/octet-stream', size: 10 }).ok, false);
  assert.equal(sanitizeFileName('../my file.pdf'), '.. my file.pdf');
  assert.equal(isSafeDownloadUrl('data:application/pdf;base64,QUJD'), true);
  assert.equal(isSafeDownloadUrl('data:text/html;base64,QUJD'), false);
  assert.equal(isSafeDownloadUrl('javascript:alert(1)'), false);
  assert.equal(maskPhone('9876543210'), '98••••••10');
});
