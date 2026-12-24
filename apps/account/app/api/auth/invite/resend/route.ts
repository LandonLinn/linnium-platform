import { askForNewInvite } from "@linnium/api-client/invites";
import { apiError } from "@linnium/api-client/server";
import { isSameOrigin } from "@linnium/auth/server";
import type { NextRequest } from "next/server";
import { z } from "zod";

const body = z.object({ token: z.string().min(1).max(512) });

/** "Ask Jamie to resend". The person has no session yet. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return apiError("forbidden", 403);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("invalid-request", 400);
  return (await askForNewInvite(parsed.data.token))
    ? Response.json({ status: "sent" })
    : apiError("unavailable", 502);
}
