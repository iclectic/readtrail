# ReadTrail implementation progress

Living tracker. Update when phases complete. Do not mark work done without evidence in the repository.

---

## Completed

### Offline 1.0 engineering on `main`

Tracker MVP, privacy URL, screenshots, licence, a11y, security triage, owner preflight.

### Presentability polish (this stage)

- [x] Human-voiced README (no em dashes)
- [x] Feature audit refreshed (screenshots marked implemented; reader stays deferred)
- [x] Soft-launch section in launch runbook (Play internal + TestFlight)
- [x] Optional crash-reporting seat (`src/services/crashReporting.ts` + docs)

---

## Current

Owner-only before public store:

1. Confirm `support@readtrail.app` is monitored
2. Expo / EAS credentials
3. Authorise production build and submit
4. Physical-device VoiceOver / TalkBack smoke

Optional: enable GitHub Pages for a cleaner privacy URL.

---

## Deferred on purpose

- AI
- Cloud sync / social
- Ebook reader (EPUB / MOBI / Kindle)
- iPad claim + tablet screenshots
- Open-source licence switch

---

## Test results

| Check | Result |
|-------|--------|
| `npm run verify` | Re-run on this stage |
| `npm run preflight` | Engineering OK; owner items remain |

---

## Next recommended action

Owner: soft-launch on an internal track, then authorise public submit when ready.
