type Env = Record<string, string | undefined>;

/**
 * Mock sign-in accepts any email, so it must never reach production.
 * Runs when next.config.ts loads (build) and again when the server starts.
 */
export function assertNoMockAuthInProduction(env: Env = process.env) {
  if (env.AUTH_MODE !== "mock") return;

  const onVercelProduction = env.VERCEL_ENV === "production";
  const onEcs = env.NODE_ENV === "production" && env.DEPLOY_TARGET === "ecs";

  if (onVercelProduction || onEcs) {
    throw new Error(
      "AUTH_MODE=mock is not allowed in production. " +
        "For a local production build of internal, unset DEPLOY_TARGET.",
    );
  }
}
