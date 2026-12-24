import { assertNoMockAuthInProduction } from "@linnium/config/deploy-guard";

/** Mock sign-in is on only when AUTH_MODE=mock, and never in production. */
export function isMockAuth() {
  assertNoMockAuthInProduction();
  return process.env.AUTH_MODE === "mock";
}

export function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}
