import { z } from "zod";

/** Written by linnium.com on `.linnium.com`. This repo only reads it. */
export const consentCookieName = "linnium_consent";

const consentSchema = z.object({
  v: z.literal(1),
  analytics: z.boolean(),
  marketing: z.boolean(),
  ts: z.string(),
});
export type Consent = z.infer<typeof consentSchema>;

/**
 * Reads the consent cookie from a `document.cookie` string. Missing,
 * unreadable or an unknown version all mean no consent.
 */
export function readConsent(cookies: string): Consent | null {
  const prefix = `${consentCookieName}=`;
  const raw = cookies
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(prefix));
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(
      decodeURIComponent(raw.slice(prefix.length)),
    );
    return consentSchema.safeParse(value).data ?? null;
  } catch {
    return null;
  }
}
