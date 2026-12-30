# InstPrint — Smart Student Printing

<img src="./instprint-card.svg" width="100%" alt="InstPrint — Smart Student Printing" />

A campus printing website: students upload an assignment PDF, InstPrint detects
the colour pages and calculates the exact price from the shop's rates, the shop
prints it, and the student collects it with a pickup OTP — no queue at the counter.

Live site:
https://aadarsh-rajput.github.io/instprint-website/

## Features

- **Home** — how it works, typical rates, FAQs
- **New order** — upload PDF/photo, automatic page count and colour-page
  detection in the browser (pdf.js renders each page and samples pixels),
  copies, double-sided, paper size, binding/lamination/staple, live price,
  shop selection, order code + pickup OTP
- **Shops** — campus print shops with their rates; shop owners can add a shop
  with rates and a Shop Desk PIN
- **Track** — order status by order code + phone number
  (Placed → Accepted → Printing → Ready → Collected)
- **Groups** — create/join a group with a code and split the bill per member
- **Shop Desk** — PIN-unlocked order queue for shop owners, status updates,
  OTP-verified handover, collected earnings

## Tech stack

- React 18 + Vite (JavaScript)
- Native browser scrolling for performance (no scroll-hijacking or
  animation libraries): CSS transitions/animations plus one
  IntersectionObserver for scroll reveals, with reduced-motion fallbacks.
  Gold dots are cached SVG tiles — slowly drifting in the hero, static on
  sections below it
- Firebase: Firestore (shops, orders, groups), Storage (uploaded documents)
- pdf.js for client-side PDF scanning
- GitHub Pages for hosting, deployed by GitHub Actions

## Architecture

```
src/
  components/   Header, Footer
  pages/        Home, NewOrder, Shops, Track, Groups, ShopDesk
  services/
    firebase.js Firebase init from environment variables
    store.js    Data layer: Firestore when configured, otherwise localStorage
  utils/
    pricing.js  Price calculation, order codes, OTPs
    pdfScan.js  Page count + colour-page detection with pdf.js
```

The data layer (`src/services/store.js`) has one interface with two backends.
When Firebase environment variables are present it uses Firestore/Storage.
When they are absent the site still runs fully in **local mode**: data is saved
in the browser's localStorage, a clearly labelled sample shop is shown, and the
footer states that Firebase is not connected. Local mode is for demo/development
only — orders are not shared between devices.

## Run locally

```bash
npm install
npm run dev
```

Open the printed local URL. To use Firebase locally, copy `.env.example` to
`.env` and fill in your Firebase web config values.

Build for production:

```bash
npm run build
```

## Firebase setup

1. Go to https://console.firebase.google.com and create a project
   (or reuse the existing InstPrint app project so app and website share one backend).
2. Add a **Web app** in Project settings and copy its config values.
3. Enable **Firestore Database** and **Storage**.
4. Publish the starter rules from `firestore.rules` and `storage.rules`
   (Firestore → Rules, Storage → Rules). **Review and tighten these rules
   before a real public launch** — they are starter rules for the college
   project flow without login; add Firebase Authentication before handling
   real student documents at scale.
5. Locally: put the values in `.env` (see `.env.example`).
6. On GitHub: add the same values as repository **Variables**
   (repo → Settings → Secrets and variables → Actions → Variables):
   `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
   `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
   `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.
   Firebase web config values are not secret keys; access is controlled by
   the Firestore/Storage rules.

## Deploy on GitHub Pages

1. Push this code to the `main` branch of `Aadarsh-Rajput/instprint-website`.
2. Repo → Settings → Pages → Source: **GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`, builds the site
   and deploys it to https://aadarsh-rajput.github.io/instprint-website/

The Vite `base` is set to `/instprint-website/` to match the Pages project path.
If the repository is renamed, update `base` in `vite.config.js`.

<!-- redeploy phone hero -->
