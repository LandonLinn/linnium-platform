import { createAuth } from "@linnium/auth/server";

export const auth = createAuth({
  app: "account",
  publicPaths: [
    "/sign-in",
    "/create-account",
    "/forgot-password",
    "/invite",
    "/api/auth",
    ...(process.env.NODE_ENV === "development" ? ["/dev"] : []),
  ],
  mockName: "Jamie Parker",
});
