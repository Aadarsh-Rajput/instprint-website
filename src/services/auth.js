// Firebase Auth email-link sign-in (free on Spark; no SMS cost).
// This is a login LINK sent to the inbox, not a numeric OTP code.
// Role (student/vendor) is kept in the local session/profile for now;
// server-set role claims + private rules are still the launch step.
import { isFirebaseConfigured, loadFirebase } from './firebase.js';
import { setSession } from './session.js';
import { normalizeEmail } from '../utils/validate.js';

const PENDING_KEY = 'instprint-email-login-pending-v1';
const SENDS_KEY = 'instprint-email-login-sends-v1';
export const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_SENDS_PER_HOUR = 5;

const read = (key, fallback) => {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback; }
  catch { return fallback; }
};
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

export function resendWaitMs(now = Date.now()) {
  const sends = read(SENDS_KEY, []).filter((t) => now - t < 60 * 60 * 1000);
  if (sends.length >= MAX_SENDS_PER_HOUR) return Math.max(0, sends[0] + 60 * 60 * 1000 - now);
  const last = sends[sends.length - 1];
  return last ? Math.max(0, last + RESEND_COOLDOWN_MS - now) : 0;
}

function friendlyError(err) {
  const code = err?.code || '';
  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return 'Email login is not switched on yet in Firebase. Enable Authentication → Sign-in method → Email/Password and turn on Email link, then try again.';
  }
  if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
    return 'This website address is not allowed for email login yet. Add it in Firebase Authentication → Settings → Authorized domains.';
  }
  if (code === 'auth/invalid-email') return 'That email ID is not valid. Check it and try again.';
  if (code === 'auth/too-many-requests') return 'Too many tries. Wait some time and try again.';
  if (code === 'auth/invalid-action-code' || code === 'auth/expired-action-code') {
    return 'This login link is expired or already used. Send a new link.';
  }
  if (code === 'auth/network-request-failed') return 'Network problem. Check connection and try again.';
  return `Email login failed${code ? ` (${code})` : ''}. Try again.`;
}

async function loadAuth() {
  if (!isFirebaseConfigured) throw new Error('Firebase is not configured for this build, so email login cannot send. Check the Firebase settings.');
  const [{ app }, authMod] = await Promise.all([loadFirebase(), import('firebase/auth')]);
  return { auth: authMod.getAuth(app), ...authMod };
}

export async function sendEmailLoginLink({ email, role, name = '' }) {
  const clean = normalizeEmail(email);
  if (!clean) throw new Error('Enter a correct email ID, for example name@gmail.com.');
  const wait = resendWaitMs();
  if (wait > 0) throw new Error(`Wait ${Math.ceil(wait / 1000)} seconds before sending another login link.`);
  try {
    const { auth, sendSignInLinkToEmail } = await loadAuth();
    await sendSignInLinkToEmail(auth, clean, {
      url: `${window.location.origin}${window.location.pathname}`,
      handleCodeInApp: true,
    });
  } catch (err) { throw new Error(err?.code ? friendlyError(err) : err.message); }
  const now = Date.now();
  write(SENDS_KEY, [...read(SENDS_KEY, []).filter((t) => now - t < 3600000), now]);
  write(PENDING_KEY, { email: clean, role, name: String(name).slice(0, 60), at: now });
  return clean;
}

export const isEmailLoginReturn = () =>
  /[?&]mode=signIn(&|$)/.test(window.location.search) && /[?&]oobCode=/.test(window.location.search);

// Returns {role,email} on success, {needsEmail:true} when the link was
// opened on a different device/browser than it was requested from.
export async function completeEmailLogin(emailInput = '') {
  const pending = read(PENDING_KEY, null);
  const email = normalizeEmail(emailInput || pending?.email || '');
  if (!email) return { needsEmail: true };
  try {
    const { auth, isSignInWithEmailLink, signInWithEmailLink } = await loadAuth();
    if (!isSignInWithEmailLink(auth, window.location.href)) throw new Error('This is not a valid login link. Send a new one.');
    const cred = await signInWithEmailLink(auth, email, window.location.href);
    const role = pending?.role === 'vendor' ? 'vendor' : 'student';
    setSession(role, cred.user.email || email, pending?.name || '', cred.user.uid);
    try { localStorage.removeItem(PENDING_KEY); } catch {}
    window.history.replaceState(null, '', `${window.location.pathname}${role === 'vendor' ? '#/partner' : '#/app'}`);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return { role, email: cred.user.email || email };
  } catch (err) { throw new Error(err?.code ? friendlyError(err) : err.message); }
}

export async function signOutAuth() {
  try { const { auth, signOut } = await loadAuth(); await signOut(auth); } catch { /* local session still cleared by caller */ }
}
