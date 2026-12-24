"use client";

import { accountRoles, type AccountRole } from "@linnium/auth/roles";
import {
  SignInButton,
  SignInError,
  SignInField,
  SignInLinkButton,
  SignInPrompt,
  SignInTextLink,
} from "@linnium/ui/sign-in";
import { Check } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Turnstile } from "@/components/turnstile";

// TODO(copy): Figma has no wording for sign-in errors or the two-step screen.
const errors: Record<string, string> = {
  credentials: "That email and password don’t match. Check them and try again.",
  code: "That code didn’t work. Enter the newest one from your app.",
  expired: "That took too long. Sign in again to get a new try.",
  "too-many-attempts": "Too many tries. Wait a few minutes and try again.",
  "bot-check": "We couldn’t check your browser. Reload the page and try again.",
  unsupported: "We can’t finish this sign-in here. Contact support for help.",
};
const fallbackError = "Something went wrong on our side. Try again.";

type Answer = { status?: string; error?: { code: string } };

async function post(path: string, body: unknown): Promise<Answer> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await response.json()) as Answer;
  } catch {
    return { error: { code: "network" } };
  }
}

export function SignInForm({
  returnPath,
  mock,
}: {
  returnPath: string;
  mock: boolean;
}) {
  const [step, setStep] = useState<"password" | "code">("password");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);

  async function submit(path: string, body: unknown) {
    setBusy(true);
    setError(null);
    const answer = await post(path, body);
    if (answer.status === "signed-in") {
      // A full load, so nothing from the signed-out page is reused.
      window.location.assign(returnPath);
      return;
    }
    setBusy(false);
    if (answer.status === "two-step") {
      setStep("code");
      return;
    }
    const code = answer.error?.code ?? "unknown";
    setError(errors[code] ?? fallbackError);
    setTurnstileToken(undefined);
    setAttempt((current) => current + 1);
    if (code === "expired") setStep("password");
    if (code === "credentials") emailRef.current?.focus();
  }

  function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void submit("/api/auth/sign-in", {
      email: form.get("email"),
      password: form.get("password"),
      remember: form.has("remember"),
      turnstileToken,
      mockRole: (form.get("mockRole") as AccountRole | null) ?? undefined,
    });
  }

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code")?.toString();
    void submit("/api/auth/two-step", { code: code?.replace(/\s/g, "") });
  }

  if (step === "code") {
    return (
      <form
        key="code"
        onSubmit={submitCode}
        className="flex flex-col gap-4.5 lg:gap-5"
      >
        {/* TODO(copy): two-step at sign-in is not designed. */}
        <SignInField
          id="code"
          name="code"
          label="Six-digit code from your authenticator app"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          required
          autoFocus
          className="font-mono"
        />
        <SignInError>{error}</SignInError>
        <SignInButton disabled={busy}>Sign in</SignInButton>
      </form>
    );
  }

  return (
    <form
      key="password"
      onSubmit={submitPassword}
      // Never put a password in the address bar, even before JavaScript loads.
      method="post"
      className="flex flex-col gap-4.5 lg:gap-5"
    >
      <SignInField
        id="email"
        name="email"
        type="email"
        label="Email"
        placeholder="you@company.com"
        autoComplete="username"
        required
        ref={emailRef}
      />
      <SignInField
        id="password"
        name="password"
        type={showPassword ? "text" : "password"}
        label="Password"
        labelAction={
          <SignInTextLink href="/forgot-password">
            Forgot password?
          </SignInTextLink>
        }
        inputAction={
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((shown) => !shown)}
            className="h-11 rounded-md px-2 text-body font-medium text-site-muted hover:text-site-off-white"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        }
        autoComplete="current-password"
        required
      />
      <label className="relative flex cursor-pointer items-center gap-3 self-start text-site-label before:absolute before:inset-x-0 before:-inset-y-3">
        <input
          type="checkbox"
          name="remember"
          className="peer relative size-5 shrink-0 cursor-pointer appearance-none rounded-sm border-[1.5px] border-site-border bg-site-black checked:border-site-teal checked:bg-site-teal"
        />
        <Check
          aria-hidden
          strokeWidth={3}
          className="pointer-events-none absolute left-0.75 hidden size-3.5 text-navy peer-checked:block"
        />
        Keep me signed in on this device
      </label>
      {mock && <MockRolePicker />}
      <Turnstile key={attempt} onToken={setTurnstileToken} />
      <SignInError>{error}</SignInError>
      <SignInButton disabled={busy}>Sign in</SignInButton>
      <div className="flex items-center gap-3.5 text-caption text-site-muted">
        <span className="h-px flex-1 bg-site-border" />
        or
        <span className="h-px flex-1 bg-site-border" />
      </div>
      <SignInLinkButton href="/sign-in/link">
        Email me a sign-in link
      </SignInLinkButton>
      <SignInPrompt
        question="New to Linnium?"
        action="Create an account"
        href="/create-account"
      />
    </form>
  );
}

/** Only with AUTH_MODE=mock, which cannot run in production. */
function MockRolePicker() {
  return (
    <label className="flex items-center justify-between rounded-field border border-dashed border-site-border px-4 py-2 text-body text-site-muted">
      Mock sign-in role
      <select
        name="mockRole"
        defaultValue="owner"
        className="h-9 rounded-md bg-site-raised px-2 text-site-off-white"
      >
        {accountRoles.map((role) => (
          <option key={role}>{role}</option>
        ))}
      </select>
    </label>
  );
}
