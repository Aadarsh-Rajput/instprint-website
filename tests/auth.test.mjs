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

import { friendlyAuthError } from '../src/utils/authError.js';
test('auth errors are short and never raw developer text', () => {
  const raw = { errors: [{ code: 'sdk_outdated', longMessage: 'This app uses an outdated version of Clerk https://clerk.com/docs upgrade SDK' }] };
  const out = friendlyAuthError(raw);
  assert.ok(out.length <= 80 && !/https?:|clerk|sdk/i.test(out));
  assert.match(friendlyAuthError({ errors: [{ code: 'form_code_incorrect' }] }), /Wrong OTP/);
  assert.match(friendlyAuthError({ errors: [{ code: 'verification_expired' }] }), /expired/);
  assert.match(friendlyAuthError(new Error('boom https://example.com')), /could not be sent/);
});
