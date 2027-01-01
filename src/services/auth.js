// Clerk free 6-digit email OTP (dev instance). No phone, no password.
// Publishable key is public by design. Role kept in local session;
// server role claims + private Firestore rules are launch steps.
import { setSession } from './session.js';
import { normalizeEmail } from '../utils/validate.js';

const PUBLISHABLE_KEY = import.meta.env?.VITE_CLERK_PUBLISHABLE_KEY
  || 'pk_test_c2VsZWN0ZWQtbWFncGllLTQwNzQuY2xlcmsuYWNjb3VudHMuZGV2JA';
const SENDS_KEY = 'instprint-otp-sends-v1';
export const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_SENDS_PER_HOUR = 5;
let clerkPromise = null;
let pending = null;

const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function resendWaitMs(now = Date.now()) {
  const sends = read(SENDS_KEY, []).filter((t) => now - t < 3600000);
  if (sends.length >= MAX_SENDS_PER_HOUR) return Math.max(0, sends[0] + 3600000 - now);
  const last = sends[sends.length - 1];
  return last ? Math.max(0, last + RESEND_COOLDOWN_MS - now) : 0;
}

async function loadClerk() {
  if (!clerkPromise) {
    clerkPromise = (async () => {
      if (!window.Clerk) {
        await new Promise((resolve, reject) => {
          const el = document.createElement('script');
          el.src = 'https://selected-magpie-4074.clerk.accounts.dev/npm/@clerk/clerk-js@5/dist/clerk.browser.js';
          el.async = true; el.crossOrigin = 'anonymous';
          el.onload = resolve; el.onerror = reject;
          document.head.appendChild(el);
        });
      }
      const clerk = new window.Clerk(PUBLISHABLE_KEY);
      await clerk.load();
      return clerk;
    })().catch((e) => { clerkPromise = null; throw e; });
  }
  return clerkPromise;
}

function friendly(err) {
  const e = err?.errors?.[0];
  const code = e?.code || '';
  if (code.includes('form_code_incorrect')) return 'Wrong OTP. Check the 6 digits and try again.';
  if (code.includes('expired')) return 'OTP expired. Send a new OTP.';
  if (code.includes('too_many') || err?.status === 429) return 'Too many tries. Wait some time and try again.';
  return e?.longMessage || e?.message || err?.message || 'OTP failed. Try again.';
}
const codeOf = (err) => err?.errors?.[0]?.code || '';

async function startSignIn(clerk, email) {
  const attempt = await clerk.client.signIn.create({ identifier: email });
  const factor = attempt.supportedFirstFactors?.find((f) => f.strategy === 'email_code');
  if (!factor) throw new Error('Email OTP is not enabled for this account.');
  await attempt.prepareFirstFactor({ strategy: 'email_code', emailAddressId: factor.emailAddressId });
  return 'signIn';
}
async function startSignUp(clerk, email, name) {
  const [firstName, ...rest] = String(name || '').trim().split(/\s+/).filter(Boolean);
  await clerk.client.signUp.create({ emailAddress: email, ...(firstName ? { firstName, lastName: rest.join(' ') || undefined } : {}) });
  await clerk.client.signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
  return 'signUp';
}

export async function sendEmailOtp({ email, role, name = '' }) {
  const clean = normalizeEmail(email);
  if (!clean) throw new Error('Enter a correct email ID, for example name@gmail.com.');
  const wait = resendWaitMs();
  if (wait > 0) throw new Error(`Wait ${Math.ceil(wait / 1000)} seconds before sending another OTP.`);
  const clerk = await loadClerk().catch(() => { throw new Error('OTP service could not load. Check connection and try again.'); });
  let mode;
  try { mode = await startSignIn(clerk, clean); }
  catch (err) {
    if (codeOf(err).includes('not_found')) {
      try { mode = await startSignUp(clerk, clean, name); }
      catch (e2) {
        if (codeOf(e2).includes('exists')) { try { mode = await startSignIn(clerk, clean); } catch (e3) { throw new Error(friendly(e3)); } }
        else throw new Error(friendly(e2));
      }
    } else throw new Error(friendly(err));
  }
  pending = { mode, email: clean, role, name: String(name).slice(0, 60) };
  const now = Date.now();
  write(SENDS_KEY, [...read(SENDS_KEY, []).filter((t) => now - t < 3600000), now]);
  return clean;
}

export async function verifyEmailOtp(code) {
  const clean = String(code || '').replace(/\D/g, '');
  if (clean.length !== 6) throw new Error('Enter the full 6-digit OTP.');
  if (!pending) throw new Error('Send OTP first, then enter the code.');
  const clerk = await loadClerk();
  try {
    const result = pending.mode === 'signIn'
      ? await clerk.client.signIn.attemptFirstFactor({ strategy: 'email_code', code: clean })
      : await clerk.client.signUp.attemptEmailAddressVerification({ code: clean });
    if (result.status !== 'complete' || !result.createdSessionId) {
      throw new Error('Login is not complete yet. Try again or send a new OTP.');
    }
    await clerk.setActive({ session: result.createdSessionId });
    const email = clerk.user?.primaryEmailAddress?.emailAddress || pending.email;
    setSession(pending.role, email, pending.name, clerk.user?.id || '');
    const out = { role: pending.role, email };
    pending = null;
    return out;
  } catch (err) { throw new Error(err?.errors ? friendly(err) : err.message); }
}

export async function signOutAuth() {
  try { const clerk = await loadClerk(); await clerk.signOut(); } catch { /* local cleared by caller */ }
}
