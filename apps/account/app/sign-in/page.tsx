import { isMockAuth, safeReturnPath } from "@linnium/auth/server";
import { Accent, SignInScreen } from "@linnium/ui/sign-in";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const returnPath = safeReturnPath(typeof next === "string" ? next : null);
  if (await auth.getSession()) redirect(returnPath);

  return (
    <SignInScreen
      current="customer"
      title="Sign in to your account."
      description="One account for billing and settings across every Linnium brand."
      panel={{
        eyebrow: "One Linnium account",
        heading: (
          <>
            Every brand, one <Accent>sign-in.</Accent>
          </>
        ),
        points: [
          "Billing and invoices for every product",
          "Plans, payment methods and receipts",
          "Team members, security and sign-in settings",
        ],
      }}
    >
      <SignInForm returnPath={returnPath} mock={isMockAuth()} />
    </SignInScreen>
  );
}
