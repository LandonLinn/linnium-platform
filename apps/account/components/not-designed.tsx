import { Accent, SignInPrompt, SignInScreen } from "@linnium/ui/sign-in";

/** Stands in for a signed-out page that has no design yet. */
export function NotDesigned({ title }: { title: string }) {
  return (
    <SignInScreen
      current="customer"
      title={title}
      description="TODO(copy): this page is not designed yet."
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
      <SignInPrompt
        question="Have a password?"
        action="Sign in"
        href="/sign-in"
      />
    </SignInScreen>
  );
}
