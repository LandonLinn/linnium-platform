import { acceptInvite, getInvite } from "@linnium/api-client/invites";
import type { InviteCalls } from "@linnium/auth/server";

export const inviteCalls: InviteCalls = {
  get: getInvite,
  accept: acceptInvite,
};
