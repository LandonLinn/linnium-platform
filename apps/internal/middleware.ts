import { auth } from "@/lib/auth";

export const middleware = auth.middleware;

export const config = {
  // Everything except Next.js's own static files. Do not skip by file
  // extension, or "/billing/x.png" would get past the guard.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
  runtime: "nodejs",
};
