import { fileURLToPath } from "node:url";
import { assertNoMockAuthInProduction } from "@linnium/config/deploy-guard";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

assertNoMockAuthInProduction();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // A self-contained server for the ECS image (LA-01). Only for that target:
  // the output uses symlinks, which Windows blocks without developer mode.
  output: process.env.DEPLOY_TARGET === "ecs" ? "standalone" : undefined,
  outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
  transpilePackages: [
    "@linnium/api-client",
    "@linnium/auth",
    "@linnium/config",
    "@linnium/ui",
  ],
};

// Source maps upload only when SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT
// are set. Without them the build still passes.
export default withSentryConfig(nextConfig, {
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  telemetry: false,
  // Tracing is off, so its router hook is not needed.
  suppressOnRouterTransitionStartWarning: true,
  bundleSizeOptimizations: {
    excludeTracing: true,
    excludeDebugStatements: true,
  },
});
