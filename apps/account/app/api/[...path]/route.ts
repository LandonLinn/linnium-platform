import { accountMockRoutes } from "@linnium/api-client/account/mock";
import { createApiRoute } from "@linnium/api-client/server";
import { auth } from "@/lib/auth";

const handler = createApiRoute({
  readSession: auth.readSession,
  mockRoutes: accountMockRoutes,
});

export {
  handler as DELETE,
  handler as GET,
  handler as PATCH,
  handler as POST,
  handler as PUT,
};
