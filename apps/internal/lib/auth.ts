import { createAuth } from "@linnium/auth/server";

export const auth = createAuth({
  app: "internal",
  publicPaths: [
    "/sign-in",
    "/api/auth",
    "/api/health",
    ...(process.env.NODE_ENV === "development" ? ["/dev"] : []),
  ],
  mockName: () => "Landon Linn",
});
