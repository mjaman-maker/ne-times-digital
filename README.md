# NE Time Digital

News website and newsroom CMS for Assam and Northeast India.
Live at **https://ne-time-digital.web.app** · CMS at **/cms**.

- **Website:** Vite + React 19 + TypeScript + Tailwind CSS v4, served by Firebase Hosting.
- **Data:** Cloud Firestore (`asia-south1`), images in Cloud Storage, sign-in with Firebase Authentication.
- **Server code:** Cloud Functions in [`functions/`](functions/) (search indexing, scheduled publishing,
  newsletter signup, contact form, team roles, link previews, sitemaps and RSS).

## Project layout

| Path | What it is |
|---|---|
| `src/routes/` | Reader pages (home, story, category, search, …) |
| `src/routes/cms/` | The CMS, loaded only when someone opens `/cms` |
| `src/lib/data/` | All Firestore reads and writes |
| `functions/src/` | Cloud Functions |
| `firestore.rules`, `storage.rules` | Security rules (who may read and write what) |
| `tests/rules/` | Tests that prove the security rules |
| `scripts/` | Seed data and the local seeding script |

## Working locally

Needs Node 22+, Java 21+ (for the emulators) and the Firebase CLI (`npm i -g firebase-tools`).

```bash
npm install
npm install --prefix functions

# Fast front-end development against the real project (read-only use)
npm run dev

# Full local copy: Auth, Firestore, Storage, Functions and Hosting emulators
npm run build:emulators     # builds the site to talk to the emulators
npm run emulators           # http://127.0.0.1:5000, emulator UI on :4000
node scripts/seed-emulator.mjs   # in a second terminal: sample stories and test accounts
```

The seed script creates `admin@example.com` and `reader@example.com` (password `password123`) in the
**emulator only**. It refuses to talk to the real project.

## Checks

```bash
npm run lint
npm run typecheck
npm test                 # web unit tests
npm run test:functions   # Cloud Functions unit tests
npm run test:rules       # security rules, runs inside the emulators
```

## Deploying

Pushing to `main` runs the checks and deploys the **website** (Hosting) through GitHub Actions.
Pull requests get a temporary preview URL.

Rules, indexes and functions are deployed by hand from a machine logged in to the Firebase CLI:

```bash
firebase deploy --only firestore:indexes        # first, when indexes change
firebase deploy --only functions
firebase deploy --only firestore:rules,storage
```

## Roles

Staff roles are Firebase Auth custom claims, not documents, so nobody can grant themselves access.

- **Admin:** everything, including Team, Categories and Settings.
- **Editor:** write, publish and schedule stories, manage videos and pages, moderate comments, read the inbox.

To add someone: they sign in once at `/cms/login`, then an admin adds their email under **CMS → Team**.
A new role takes effect when they reload the CMS.
