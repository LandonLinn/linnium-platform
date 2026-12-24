import * as Sentry from "@sentry/nextjs";

// Errors only (A-08). With no DSN set, Sentry stays off.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
});
