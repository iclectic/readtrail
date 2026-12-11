# Crash reporting (optional)

ReadTrail ships without a third-party crash reporter for 1.0.

A no-op seat lives in `src/services/crashReporting.ts`. The error boundary and bootstrap failure path call `reportError`. Nothing leaves the device until you wire a vendor.

## When you are ready

1. Choose a service (Sentry, Bugsnag, or similar).
2. Add the SDK with Expo-compatible packages only.
3. Put init and capture calls inside `initCrashReporting` / `reportError`.
4. Keep the DSN in EAS secrets or local env. Never commit it.
5. Confirm privacy copy still matches (no unexpected uploads).

Until then, treat console logs and store crash dashboards (once listed) as your first signal.
