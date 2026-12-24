import { staffRoles } from "@linnium/auth/roles";
import { z } from "zod";
import { request } from "../client";

export const staffMeSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  roles: z.array(z.enum(staffRoles)),
});
export type StaffMe = z.infer<typeof staffMeSchema>;

export const getStaffMe = (signal?: AbortSignal) =>
  request("/staff/me", staffMeSchema, { signal });
