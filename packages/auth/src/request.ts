import type { NextRequest } from "next/server";

/**
 * Blocks other sites from posting to our routes with someone's cookies.
 * SameSite=Lax already stops most of this. This is the second lock.
 */
export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Only paths inside this app, so a link cannot send someone elsewhere. */
export function safeReturnPath(next: string | null | undefined) {
  if (!next?.startsWith("/")) return "/";
  try {
    const base = "http://app.invalid";
    const url = new URL(next, base);
    if (url.origin !== base || url.pathname.startsWith("/api/")) return "/";
    const path = url.pathname + url.search;
    return path.startsWith("//") ? "/" : path;
  } catch {
    return "/";
  }
}
