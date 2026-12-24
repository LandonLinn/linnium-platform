import { accountRoles } from "@linnium/auth/roles";
import { z } from "zod";
import { request } from "../client";

export const meSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  /** One person can belong to several businesses, with a role in each. */
  businesses: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      role: z.enum(accountRoles),
      locationCount: z.number().int(),
    }),
  ),
});
export type Me = z.infer<typeof meSchema>;

export const getMe = (signal?: AbortSignal) =>
  request("/me", meSchema, { signal });
