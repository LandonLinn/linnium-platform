import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { isMockAuth } from "./env";

// Encrypts the short-lived state we keep in cookies (a half-finished two-step
// sign-in, the SSO request, a mock session) so it cannot be read or changed.

function key() {
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32 && !isMockAuth()) {
    throw new Error("SESSION_SECRET must be at least 32 characters.");
  }
  return createHash("sha256").update(`linnium-seal:${secret}`).digest();
}

/** `purpose` stops a value sealed for one cookie from working in another. */
export function seal(purpose: string, value: unknown, maxAgeSeconds: number) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(purpose));
  const body = Buffer.concat([
    cipher.update(
      JSON.stringify({ value, expires: Date.now() + maxAgeSeconds * 1000 }),
    ),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** Returns null when the value is missing, changed or expired. */
export function unseal(purpose: string, sealed: string | undefined): unknown {
  if (!sealed) return null;
  try {
    const data = Buffer.from(sealed, "base64url");
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key(),
      data.subarray(0, 12),
      { authTagLength: 16 },
    );
    decipher.setAAD(Buffer.from(purpose));
    decipher.setAuthTag(data.subarray(12, 28));
    const text = Buffer.concat([
      decipher.update(data.subarray(28)),
      decipher.final(),
    ]).toString();
    const { value, expires } = JSON.parse(text) as {
      value: unknown;
      expires: number;
    };
    return Date.now() < expires ? value : null;
  } catch {
    return null;
  }
}
