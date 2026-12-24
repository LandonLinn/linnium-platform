import { assertNoMockAuthInProduction } from "@linnium/config/deploy-guard";
import * as Sentry from "@sentry/nextjs";

export async function register() {
  // The build already checks this. AUTH_MODE can also be set at run time.
  assertNoMockAuthInProduction();

  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
