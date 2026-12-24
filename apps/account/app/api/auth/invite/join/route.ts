import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { inviteCalls } from "@/lib/invites";

export const POST = (request: NextRequest) =>
  auth.joinWithInvite(request, inviteCalls);
