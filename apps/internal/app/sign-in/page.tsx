import { staffRoles } from "@linnium/auth/roles";
import { isMockAuth, safeReturnPath } from "@linnium/auth/server";
import { urls } from "@linnium/config/urls";
import {
  Accent,
  SignInButton,
  SignInError,
  SignInField,
  SignInPrompt,
  SignInScreen,
} from "@linnium/ui/sign-in";
import { LockKeyhole } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export const metadata: Metadata = { title: "Team sign-in" };

// TODO(copy): Figma has no wording for sign-in errors.
const errors: Record<string, string> = {
  email: "Enter your work email.",
  sso: "Sign-in didn’t finish. Try again.",
  "not-staff": "This Google account isn’t approved for Linnium staff sign-in.",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<
    Record<"next" | "error", string | string[] | undefined>
  >;
}) {
  const { next, error } = await searchParams;
  const returnPath = safeReturnPath(typeof next === "string" ? next : null);
  if (await auth.getSession()) redirect(returnPath);

  return (
    <SignInScreen
      current="employee"
      title={
        <>
          Team <Accent>sign-in.</Accent>
        </>
      }
      description="For Linnium staff only. Sign in with your work account."
      panel={{
        eyebrow: "Linnium team",
        heading: (
          <>
            Every brand, run from one <Accent>place.</Accent>
          </>
        ),
        points: [
          "Support inbox and customer accounts",
          "Brand admin for Repyx and what comes next",
          "Every action logged and reviewable",
        ],
      }}
    >
      <form
        action="/api/auth/sso"
        method="post"
        className="flex flex-col gap-4.5 lg:gap-5"
      >
        <input type="hidden" name="next" value={returnPath} />
        <SignInField
          id="email"
          name="email"
          type="email"
          label="Work email"
          placeholder="you@linnium.com"
          autoComplete="username"
          required
        />
        {isMockAuth() && (
          <label className="flex items-center justify-between rounded-field border border-dashed border-site-border px-4 py-2 text-body text-site-muted">
            Mock sign-in role
            <select
              name="role"
              className="h-9 rounded-md bg-site-raised px-2 text-site-off-white"
            >
              {staffRoles.map((role) => (
                <option key={role}>{role}</option>
              ))}
            </select>
          </label>
        )}
        <SignInError>
          {typeof error === "string" ? errors[error] : null}
        </SignInError>
        <SignInButton>Continue with SSO</SignInButton>
      </form>
      <p className="flex items-start gap-3 rounded-field border border-site-border px-4 py-3.5 text-body leading-normal text-site-muted">
        <LockKeyhole aria-hidden className="size-5 shrink-0" />
        Only approved staff can sign in here. Every sign-in and admin action is
        logged.
      </p>
      <SignInPrompt
        question="Not on the team?"
        action="Customer sign-in"
        href={`${urls.account}/sign-in`}
      />
    </SignInScreen>
  );
}
