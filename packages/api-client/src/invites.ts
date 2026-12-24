import { z } from "zod";
import * as sample from "./account/fixtures";
import { mockState, record } from "./account/mock-state";

// Server only. People open an invite before they have a sign-in, so these
// calls carry the invite token instead of an access token.

export const inviteSchema = z.object({
  status: z.enum(["open", "expired"]),
  businessId: z.string(),
  businessName: z.string(),
  invitedBy: z.string(),
  email: z.string(),
  roleId: z.string(),
  /** The role inside the product, such as "Coach". */
  access: z
    .object({ product: z.enum(["repyx"]), roleName: z.string() })
    .nullable(),
  requireTwoStep: z.boolean(),
});
export type Invite = z.infer<typeof inviteSchema>;

const isMock = () => process.env.API_MODE === "mock";

async function call(token: string, path = "", init: RequestInit = {}) {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) throw new Error("API_BASE_URL is not set.");
  return fetch(
    `${baseUrl.replace(/\/$/, "")}/invites/${encodeURIComponent(token)}${path}`,
    { ...init, cache: "no-store", signal: AbortSignal.timeout(10_000) },
  );
}

/**
 * Null when there is no such invite. In mock mode the token is the invite's id
 * ("sam"), and "expired" shows the expired page.
 */
export async function getInvite(token: string): Promise<Invite | null> {
  if (!isMock()) {
    const response = await call(token);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Invite failed: ${response.status}`);
    return inviteSchema.parse(await response.json());
  }
  const state = mockState("northside", null);
  const expired = token === "expired";
  const invite = expired
    ? sample.team.invites[0]
    : state.team.invites.find(({ id }) => id === token);
  if (!invite) return null;
  return {
    status:
      expired || Date.parse(invite.expiresAt) < Date.parse(state.now)
        ? "expired"
        : "open",
    businessId: "northside",
    businessName: state.details.name,
    invitedBy: invite.invitedBy,
    email: invite.email,
    roleId: invite.roleId,
    access: invite.access,
    requireTwoStep: state.security.rules.requireTwoStep,
  };
}

/** Joins the business. The backend checks the email matches the invite. */
export async function acceptInvite(
  token: string,
  person: { name: string; email: string; accessToken: string | null },
): Promise<boolean> {
  if (!isMock()) {
    const response = await call(token, "/accept", {
      method: "POST",
      headers: { authorization: `Bearer ${person.accessToken}` },
    });
    return response.ok;
  }
  const state = mockState("northside", null);
  const { team } = state;
  const invite = team.invites.find(({ id }) => id === token);
  if (!invite) return false;
  const role = team.roles.find(({ id }) => id === invite.roleId);
  team.invites = team.invites.filter((item) => item !== invite);
  team.members.push({
    id: invite.id,
    name: person.name,
    email: invite.email,
    roleId: invite.roleId,
    access: invite.access,
    twoStep: false,
    lastActiveAt: null,
  });
  const actor = {
    name: person.name,
    email: invite.email,
    roleName: role?.name ?? null,
  };
  record(state, actor, "signed in from *Chrome on Windows*", "security");
  const access = invite.access
    ? `, with Repyx access as ${invite.access.roleName}`
    : "";
  record(
    state,
    actor,
    `joined ${state.details.name} as a ${role?.name}${access}`,
    "team",
  );
  return true;
}

/** "Ask Jamie to resend" on the expired page. Emails whoever sent it. */
export async function askForNewInvite(token: string): Promise<boolean> {
  if (isMock()) return true;
  return (await call(token, "/resend-request", { method: "POST" })).ok;
}
