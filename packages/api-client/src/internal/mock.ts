import type { MockRoutes } from "../server";
import type { StaffMe } from "./index";

export const internalMockRoutes: MockRoutes = {
  "GET /staff/me": ({ session }): StaffMe => ({
    id: session.userId,
    name: session.name,
    email: session.email,
    roles: session.staffRoles,
  }),
};
