import { logger } from "../utils/logger";

/**
 * Optional crash / error reporting seat.
 *
 * No vendor is wired for 1.0. Keep this module as the single place to attach
 * Sentry, Bugsnag, or similar once the owner chooses a service and a DSN.
 * Until then everything is a local log only.
 */

let initialised = false;

export function initCrashReporting(): void {
  if (initialised) return;
  initialised = true;
  // Intentional no-op: add vendor SDK init here when authorised.
}

export function reportError(
  error: unknown,
  context?: Record<string, unknown>
): void {
  logger.error("[crash]", error, context ?? {});
  // Vendor captureException / notify would go here.
}

export function reportMessage(
  message: string,
  context?: Record<string, unknown>
): void {
  logger.warn("[crash]", message, context ?? {});
}
