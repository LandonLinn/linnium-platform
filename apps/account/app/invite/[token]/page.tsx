import { getInvite } from "@linnium/api-client/invites";
import { appConfig } from "@linnium/config/app-config";
import { isMockAuth } from "@linnium/auth/server";
import { TextButton } from "@linnium/ui";
import { Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { plural } from "@/lib/format";
import { AskToResend, InviteFlow, JoinWithSession } from "./invite-flow";
import { InviteCard, InviteLayout, InviteTitle } from "./layout-parts";

export const metadata: Metadata = { title: "Accept your invite" };

export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const token = decodeURIComponent((await params).token);
  const [invite, session] = await Promise.all([
    getInvite(token),
    auth.getSession(),
  ]);
  const signIn = (question: string) => (
    <p className="text-center text-body-small text-text-secondary">
      {question}{" "}
      <TextButton asChild>
        <Link href="/sign-in">Sign in</Link>
      </TextButton>
    </p>
  );

  if (invite?.status !== "open") {
    const first = invite?.invitedBy.split(" ")[0];
    const days = plural(appConfig.invites.expireAfterDays, "day");
    return (
      <InviteLayout>
        <InviteCard>
          <span className="flex size-11 items-center justify-center rounded-full bg-surface-subtle text-text-secondary">
            <Clock aria-hidden className="size-5" />
          </span>
          {invite ? (
            <>
              <InviteTitle title="This invite has expired">
                Invites last {days} for security. Ask {invite.invitedBy} at{" "}
                {invite.businessName} to send a new one, then use the link in
                that email.
              </InviteTitle>
              <AskToResend token={token} name={first ?? invite.invitedBy} />
            </>
          ) : (
            // TODO(copy): Figma has no page for a wrong or used link.
            <InviteTitle title="This invite link doesn’t work">
              It may have been used or taken back. Ask the person who invited
              you to send a new one.
            </InviteTitle>
          )}
          {signIn("Already joined?")}
        </InviteCard>
      </InviteLayout>
    );
  }

  return (
    <InviteLayout>
      {session ? (
        <JoinWithSession
          token={token}
          invite={invite}
          signedInAs={session.email}
        />
      ) : (
        <InviteFlow token={token} invite={invite} mock={isMockAuth()} />
      )}
    </InviteLayout>
  );
}
