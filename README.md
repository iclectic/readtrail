# ReadTrail

A small, offline reading tracker for Android and iOS.

You keep a personal library. You log pages and timed sessions. You jot notes when something sticks. Goals and stats stay on your phone.

There is no account for the core app. No feed. No social layer. If you never search a catalogue, it never needs the network.

Built with Expo, React Native, TypeScript, and SQLite.


## What it is (and is not)

ReadTrail is a **tracker**, not an ebook reader.

It does not open EPUB, MOBI, or Kindle files. You add books yourself (or look one up), then record how you are getting on.

That keeps the product honest and local. If you want a full reader later, that would be a different build of the product.


## Features

**Library**
Add books by hand or look up a title or ISBN. Filter by status, format, ownership, genre, tags, and collections. Covers are optional.

**Progress**
Update the page you are on. History is kept. Status can move to finished when you hit the end.

**Sessions**
Start a timer while you read. Stop when you are done. Duration is stored against the book.

**Journal**
Notes, quotations, and reflections live on each book. Favourites can feed into Reading Memory later.

**Goals and insights**
Daily, weekly, monthly, or yearly targets. Streaks, pages advanced, time spent, and a simple annual report you can share.

**Discover**
Optional Open Library search when you are online. Local recommendations come from your own shelves when you are not.

**Backup**
Export and import JSON, CSV, or Markdown notes through the system share sheet.


## Privacy in plain terms

Your reading data sits in SQLite on the device.

Catalogue and ISBN lookups only run when you ask for them. Camera is only for ISBN barcodes. Notifications are only for an optional daily reminder.

The public privacy page is here:

https://cdn.jsdelivr.net/gh/iclectic/readtrail@main/docs/site/privacy/

Source files live under `docs/site/privacy/`. You can point `PRIVACY_POLICY_URL` at a cleaner host later if you prefer.


## Getting started

You will need Node.js LTS, npm, and either Expo Go or a simulator / emulator.

```bash
npm install
npm run start
```

Quality gate before you change much:

```bash
npm run verify
```

That runs typecheck, tests, and lint.

Owner launch check (screenshots, security floor, go / no-go list):

```bash
npm run preflight
```


## Project layout

A short map, not a tour.

| Path | Role |
|------|------|
| `App.tsx` | Bootstrap, error boundary, theme, onboarding, navigation |
| `src/domain/` | Pure rules (progress, streaks, goals, analytics) |
| `src/db/` | SQLite, migrations, repositories |
| `src/services/` | Progress, sessions, backup, metadata, recommendations |
| `src/theme/` and `src/components/` | Paper & Ink design system |
| `src/screens/` | Library, Discover, Goals, Stats, Settings, Notes |
| `docs/` | Architecture, launch runbook, store copy, checklists |
| `store/` | Listing metadata and phone screenshots |
| `CHANGELOG.md` | What changed for the 1.0 candidate |


## Builds

EAS profiles for development, preview, and production are in `eas.json`.

```bash
eas build --profile production --platform ios
eas build --profile production --platform android
```

Do not submit to the stores, and do not spend on Apple or Google accounts, until you have explicitly decided to. Details: `docs/EAS_RELEASE.md` and `docs/LAUNCH_RUNBOOK.md`.

Soft launch notes (internal testing / TestFlight) are in the same runbook.


## Docs worth opening

- `docs/LAUNCH_RUNBOOK.md` for shipping
- `docs/STORE_LISTING.md` for en-GB listing copy
- `docs/ACCESSIBILITY.md` for a11y status
- `docs/SECURITY.md` for dependency triage
- `docs/IMPLEMENTATION_PROGRESS.md` for what is done
- `docs/design/DESIGN_SYSTEM.md` for Paper & Ink


## Licence

Proprietary. See [`LICENSE`](./LICENSE).

All rights reserved. The project is not licensed for reuse unless an open-source licence is published here on purpose later.
