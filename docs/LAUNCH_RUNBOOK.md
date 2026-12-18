# ReadTrail launch runbook (owner)

Single checklist for shipping 1.0 after the engineering stack merges. **Do not submit builds or spend on store accounts without explicit authorisation.**

## 0. Merge status

The offline 1.0 engineering stack is on `main` (through screenshots #21 and later polish).

```bash
npm run preflight
```

Runs verify, screenshot pack check, security audit, and prints engineering OK vs owner-gated blockers. Dependency notes: [SECURITY.md](./SECURITY.md). Phone-first: `ios.supportsTablet` is false. Capture phone screenshots only unless you re-enable tablet.

---

## 1. Privacy URL (blocking for stores)

**Current public URL (wired in `src/config/release.ts`):**  
`https://cdn.jsdelivr.net/gh/iclectic/readtrail@main/docs/site/privacy/`  
(serves `docs/site/privacy/` from `main` via jsDelivr)

Optional upgrades:

1. Enable GitHub Pages (**Settings → Pages → Source: GitHub Actions**) and re-run **Deploy privacy site**.  
2. Or confirm the Cursor **readtrail-privacy** publish as **public**.  
3. Replace `PRIVACY_POLICY_URL` with the Pages/custom domain once preferred.  
4. Paste the live URL into App Store Connect and Play Console.

---

## 2. Support and legal

| Item | Action |
|------|--------|
| Support email | Confirm `support@readtrail.app` mailbox is monitored |
| Licence | ☑ Proprietary `LICENSE` on main (change only if you want open source) |
| Data safety | File from [DATA_SAFETY.md](./DATA_SAFETY.md) |
| Age rating | File from [AGE_RATING.md](./AGE_RATING.md) |
| Encryption | Already declared via `ITSAppUsesNonExemptEncryption: false` — see [EXPORT_COMPLIANCE.md](./EXPORT_COMPLIANCE.md) |

---

## 3. Screenshots

Phone set is in [`store/screenshots/en-GB/`](../store/screenshots/en-GB/) (captured on Android emulator 1080×2400 from the shipping UI + demo seed). Re-capture on a physical device if you want store polish beyond emulator chrome.

1. Optional refresh: follow [SCREENSHOT_GUIDE.md](./SCREENSHOT_GUIDE.md).  
2. `npm run check:screenshots`  
3. Listing copy: [STORE_LISTING.md](./STORE_LISTING.md) / `store/metadata/en-GB/`.  
4. Feature graphic: upload `docs/site/feature-graphic.png`.

---

## 4. Device QA (before production submit)

```bash
npm run verify
# optional, with app installed:
npx maestro test .maestro/smoke-library.yaml
npx maestro test .maestro/smoke-add-book.yaml
npx maestro test .maestro/smoke-clear-data.yaml
```

Manual charter: [TEST_STRATEGY.md](./TEST_STRATEGY.md) § manual + [ACCESSIBILITY.md](./ACCESSIBILITY.md) device checks.

---

## 5. Soft launch (recommended before public)

Do this on a closed track first. It catches signing and listing mistakes cheaply.

### Android (Play internal / closed testing)

1. Link the EAS project and create a production (or preview) Android build.
2. Create an **internal testing** track in Play Console.
3. Upload the AAB, add yourself (and a tiny tester list).
4. Install from the track on a physical phone.
5. Smoke: add a book, update progress, export JSON, open privacy notice.

### iOS (TestFlight)

1. Production iOS build via EAS.
2. Upload to App Store Connect.
3. Add internal testers (or a small external group with notes from `docs/STORE_LISTING.md`).
4. Install from TestFlight on a physical iPhone.
5. Same smoke as Android, plus VoiceOver on the add-book and progress paths.

Only move to production submit when that closed track feels boringly fine.

---

## 6. EAS production (authorisation required)

See [EAS_RELEASE.md](./EAS_RELEASE.md).

```bash
eas build --profile production --platform ios
eas build --profile production --platform android
```

After listings exist:

1. Set `APP_STORE_ID` in `src/config/release.ts`.
2. Set `PLAY_STORE_LISTING_LIVE = true`.
3. Patch-release so **Rate ReadTrail** opens the stores.

Submit only with explicit authorisation:

```bash
eas submit --profile production --platform ios
eas submit --profile production --platform android
```

---

## 7. Post-launch

- Monitor support mailbox for 48h.
- Crash reporting seat is ready but empty; see [CRASH_REPORTING.md](./CRASH_REPORTING.md) if you want a vendor later.
- Hotfix vs binary: prefer store binary for schema migrations; EAS Update only for JS-only fixes that do not require native/schema changes.

---

## Related docs

- [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md)
- [STORE_ASSETS.md](./STORE_ASSETS.md)
- [VERIFICATION_REPORT.md](./VERIFICATION_REPORT.md)
- [IMPLEMENTATION_PROGRESS.md](./IMPLEMENTATION_PROGRESS.md)
- [CRASH_REPORTING.md](./CRASH_REPORTING.md)

