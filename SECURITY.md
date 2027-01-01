# InstPrint security checklist

Plain rule: **the website is safer now, but it is not private yet.**
Anyone who knows the Firebase project can still read the current public
Firestore collections until Auth + private rules are live. Do not launch
with real student documents before the launch steps below.

## Done in code (this pass)

- Pickup OTP is now **6 digits** (crypto-random, no modulo bias).
- Order code is `IP-` + **8 characters**; group code is **8 characters**.
- New shops store only a **salted SHA-256 PIN hash** (`pinHash` + `pinSalt`),
  never the plain PIN. Old plain-PIN shops still unlock (migration path).
- Shop Desk auto-locks after **30 minutes**; only shop id + expiry are kept
  in tab session storage.
- Wrong PIN / OTP / tracking / group-join tries lock locally after
  **5 failures for 5 minutes** (client speed bump, not server security).
- Tracking masks the phone number and never shows the OTP or file.
  Shop Desk also masks the customer phone.
- Uploads accept only **PDF, DOC, DOCX, PNG, JPG/JPEG** with matching
  type, non-empty, max 25 MB in the form; filenames are sanitised.
  Downloads only allow HTTPS or safe document/image data URLs.
- CSP, referrer and permissions meta tags in `index.html`.
- `firestore.rules` now validates shapes: code/OTP/phone formats, page and
  rate bounds, status moves one step forward only, group member cap (50),
  file data-URL type/size cap, deletes denied.

## Must publish in Firebase console (after this website build is live)

1. Firestore → Rules → paste the new `firestore.rules` → Publish.
   Order matters: new rules require 6-digit OTP, 8-character codes and
   hashed shop PINs, so publish **after** deploying this build.
2. Test one full order + Shop Desk status flow + group create/join.
3. Keep the project on the free Spark plan; do not enable Blaze/billing
   without an explicit decision. Cloud Storage stays off for now.

## Before real launch / app release

- [ ] Firebase Authentication for students and shop owners.
- [ ] Publish private rules based on `firestore.rules.secure-next`:
      orders readable only by their student or shop owner.
- [ ] Move OTP out of the order document: hashed secret + server-side
      verification (Cloud Function) for the Collected step.
- [ ] Enable **App Check** and Auth/Firestore rate limits + alerts.
- [ ] Move files to access-controlled Storage (Blaze decision needed) or
      keep the small-file Firestore limit and say so honestly in the app.
- [ ] Shop approval/verification before a shop can receive orders.
- [ ] Privacy policy, data deletion flow, and order/file retention limit.
- [ ] Re-test: wrong OTP/PIN lockout, expired desk session, tracking with
      wrong phone, oversized/wrong-type upload, one full order journey.

## Known remaining risk today

Public read means order codes, phone numbers, OTPs and small stored files
in Firestore can be read by someone who queries the project directly.
Client lockouts and hashed PINs do not fix that — Auth + private rules do.

## Restructured demo surfaces (2027-01-01)

- Routes: `#/` public, `#/app` student, `#/partner` vendor (hash routes for GitHub Pages).
- "Enter as student/vendor" is a labelled DEMO login only — no real identity.
  Before real launch: Firebase Auth phone OTP, server-set role claims
  (student/vendor/admin), private Firestore rules (see
  `firestore.rules.secure-next`), App Check, server-side OTP verification,
  vendor approval, and private file storage with signed URLs.
- Demo orders use the existing store and hardened field-allowlist rules;
  status moves one step at a time (Placed → Accepted → Printing → Ready →
  Collected) and vendor OTP entry keeps the 5-try lockout. Vendor catalogue
  edits and stationery lines are localStorage-only in the demo because the
  current rules allowlist order/shop fields.

## Toolkit 19-hole audit (2027-01-01)
Pass/fixed now: input sanitization (phone 10-digit, text control-char strip, length caps), upload type/size + safe download URLs, CSP/referrer/permissions + upgrade-insecure-requests, HTTPS (GitHub Pages), client lockouts (5 tries/5 min), IDOR resistance (8-char order/group codes, 6-digit OTP, masked phone), Firestore allowlist + one-step status + deletes denied, no secrets/debug/console in src, XSS (React escaping, no innerHTML/eval), parameterized queries N/A (Firestore SDK), CORS N/A (no custom API).
Needs launch: row-level/private rules + Firebase Auth role claims, auth on every API (Cloud Functions), never-trust-frontend server price/OTP, server rate limiting, CAPTCHA/App Check on public forms, admin audit logs + hidden admin, private storage signed URLs, dependency audit in CI (npm audit blocked by registry policy in this environment), webhook signature verification when payments added. Updated no-Legal Firestore rules still need publishing in Firebase console.

## Email-link login (2027-01-01)
- Student/vendor login is email-only: Firebase Auth email-link sign-in
  (free Spark, no SMS). It sends a login LINK, not a numeric OTP.
- Console step required once: Authentication → Sign-in method →
  Email/Password → enable, and turn ON "Email link (passwordless
  sign-in)". Authentication → Settings → Authorized domains must include
  `aadarsh-rajput.github.io` (and `localhost` for local testing).
- Until that is enabled the UI shows the Firebase error plainly; it never
  fakes a sent link. "Continue without login (showing only)" is a guest
  view, not a verified sign-in.
- Who has logged in / how many: Firebase Console → Authentication →
  Users lists every email, UID and last sign-in. Role is local session
  state today; server role claims + private rules remain launch steps.
- Resend is cooled down 60s, max 5 sends/hour in the browser; Firebase
  also rate-limits server-side.
