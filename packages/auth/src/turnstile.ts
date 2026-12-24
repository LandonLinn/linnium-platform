import { z } from "zod";
import { isMockAuth } from "./env";

/**
 * Asks Cloudflare whether the bot check passed (I-06). Without a secret key it
 * passes in mock mode and fails everywhere else.
 */
export async function passesTurnstile(token: string | undefined) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return isMockAuth();
  if (!token) return false;
  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response: token }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    );
    const result = z
      .object({ success: z.boolean() })
      .safeParse(await response.json());
    return result.success && result.data.success;
  } catch {
    return false;
  }
}
