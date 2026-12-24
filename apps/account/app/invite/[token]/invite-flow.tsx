"use client";

import type { Invite } from "@linnium/api-client/invites";
import {
  Badge,
  Button,
  Checkbox,
  cn,
  Field,
  Input,
  Note,
  TextButton,
} from "@linnium/ui";
import { ShieldCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { selectBusiness } from "@/components/business-provider";
import { focusFirstError, readText } from "@/components/dialogs/form-values";
import { ExternalLink } from "@/components/external";
import { RadioCard } from "@/components/radio-card";
import { BusinessTile } from "@/components/shell/business-switcher";
import { useSignOut } from "@/components/shell/sign-out";
import { Turnstile } from "@/components/turnstile";
import { links } from "@/lib/links";
import { InviteCard, InviteTitle } from "./layout-parts";

// TODO(copy): Figma has no wording for these errors.
const messages: Record<string, string> = {
  invite: "This invite no longer works. Ask for a new one.",
  "has-sign-in":
    "You already have a Linnium sign-in. Use “Sign in to accept” below.",
  password: "Pick a longer password with letters, numbers and a symbol.",
  "bot-check": "We couldn’t check your browser. Reload the page and try again.",
  unauthenticated: "Your session ended. Reload the page and sign in again.",
};
const fallback = "Something went wrong on our side. Try again.";

/** Null when it worked, otherwise what to tell the person. */
async function post(path: string, body: unknown): Promise<string | null> {
  try {
    const response = await fetch(`/api/auth/invite/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return null;
    const answer = (await response.json()) as { error?: { code: string } };
    return messages[answer.error?.code ?? ""] ?? fallback;
  } catch {
    return fallback;
  }
}

function finish(invite: Invite) {
  selectBusiness(invite.businessId);
  // A full load, so nothing from the signed-out page is reused.
  window.location.assign("/?welcome=1");
}

function Problem({ children }: { children: string | null }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-1.5 text-body-small font-medium text-error empty:hidden"
    >
      {children && (
        <>
          <TriangleAlert aria-hidden className="size-4 shrink-0" />
          {children}
        </>
      )}
    </p>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {[1, 2, 3].map((item) => (
        <span
          key={item}
          aria-hidden
          className={cn(
            "h-1 flex-1 rounded-full",
            item <= step ? "bg-navy" : "bg-border",
          )}
        />
      ))}
      <p className="text-caption text-text-secondary">Step {step} of 3</p>
    </div>
  );
}

function InvitedBy({ invite }: { invite: Invite }) {
  return (
    <div className="flex items-center gap-3 rounded-md bg-surface-subtle px-3 py-2.5">
      <BusinessTile name={invite.businessName} className="size-8" />
      <div className="min-w-0">
        <p className="text-body-small font-medium text-text-primary">
          {invite.businessName}
        </p>
        <p className="text-caption text-text-secondary">
          {invite.invitedBy} invited you
          {invite.access && (
            <> &nbsp;·&nbsp; Repyx as {invite.access.roleName}</>
          )}
        </p>
      </div>
    </div>
  );
}

export function InviteFlow({
  token,
  invite,
  mock,
}: {
  token: string;
  invite: Invite;
  mock: boolean;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  // Two-step setup is not designed past the choice, so with real sign-ins this
  // step waits until there is a page to open (docs/open-items.md).
  const next = mock ? () => setStep(2) : () => finish(invite);
  return (
    <InviteCard>
      <Progress step={step} />
      {step === 1 ? (
        <CreateSignIn token={token} invite={invite} mock={mock} onDone={next} />
      ) : (
        <ProtectSignIn invite={invite} />
      )}
    </InviteCard>
  );
}

/** One point each for length, more length, mixed case, and numbers or symbols. */
function passwordScore(password: string) {
  if (!password) return 0;
  const points = [
    password.length >= 8,
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password) && /[^a-z\d]/i.test(password),
  ].filter(Boolean).length;
  return password.length < 8 ? 1 : Math.max(1, points);
}
// TODO(copy): Figma only shows "Strong", with three of four bars.
const strengths = ["", "Weak", "Fair", "Strong", "Very strong"];

function Strength({ password }: { password: string }) {
  const score = passwordScore(password);
  const good = score >= 3;
  return (
    <div className="flex h-4 items-center gap-1">
      {[1, 2, 3, 4].map((bar) => (
        <span
          key={bar}
          aria-hidden
          className={cn(
            "h-1 flex-1 rounded-full",
            bar > score ? "bg-border" : good ? "bg-success" : "bg-warning",
          )}
        />
      ))}
      <p
        aria-live="polite"
        className={cn("text-caption", good ? "text-success" : "text-warning")}
      >
        {score > 0 && (
          <>
            <span className="sr-only">Password strength: </span>
            {strengths[score]}
          </>
        )}
      </p>
    </div>
  );
}

/** Figma 53:5987 */
function CreateSignIn({
  token,
  invite,
  mock,
  onDone,
}: {
  token: string;
  invite: Invite;
  mock: boolean;
  onDone: () => void;
}) {
  const id = useId();
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = readText(form)("name");
    // TODO(copy): Figma has no wording for these errors.
    const next: Record<string, string> = {};
    if (!name) next.name = "Enter your name.";
    if (password.length < 8) next.password = "Use at least 8 characters.";
    if (!agreed) next.agreed = "Agree to the terms to continue.";
    setErrors(next);
    setProblem(null);
    if (focusFirstError(form, next)) return;
    setBusy(true);
    const failed = await post("accept", {
      token,
      name,
      password,
      agreed,
      turnstileToken,
    });
    if (!failed) return onDone();
    setBusy(false);
    setProblem(failed);
    setTurnstileToken(undefined);
    setAttempt((current) => current + 1);
  }

  return (
    <form
      noValidate
      // Never put a password in the address bar, even before JavaScript loads.
      method="post"
      onInput={() => setErrors({})}
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-4"
    >
      <InvitedBy invite={invite} />
      <InviteTitle title="Create your sign-in">
        One sign-in for every Linnium product {invite.businessName} gives you.
      </InviteTitle>
      {mock && (
        <>
          {/* Needs Google set up for customers in Cognito, so it only shows in
              mock mode for now (docs/open-items.md). */}
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void post("accept", {
                token,
                name: "Sam Ortiz",
                password: "mock-google",
                agreed: true,
              }).then((failed) => {
                setBusy(false);
                if (failed) setProblem(failed);
                else onDone();
              });
            }}
          >
            Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-caption text-text-secondary">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}
      <Field label="Email" helper="From your invite. Can’t be changed here.">
        <Input
          type="email"
          name="username"
          autoComplete="username"
          readOnly
          value={invite.email}
          className="text-text-secondary"
        />
      </Field>
      <Field label="Full name" error={errors.name}>
        <Input name="name" autoComplete="name" maxLength={100} />
      </Field>
      <div className="flex flex-col gap-2">
        <Field label="Password" error={errors.password}>
          <Input
            type="password"
            autoComplete="new-password"
            maxLength={256}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <Strength password={password} />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2.5">
          <Checkbox
            id={`${id}-agree`}
            checked={agreed}
            aria-invalid={!!errors.agreed || undefined}
            aria-describedby={`${id}-agree-error`}
            onCheckedChange={(next) => {
              setAgreed(next === true);
              setErrors({});
            }}
          />
          <label
            htmlFor={`${id}-agree`}
            className="text-caption text-text-secondary"
          >
            I agree to the{" "}
            <ExternalLink href={links.terms} className="underline">
              Terms of Service
            </ExternalLink>{" "}
            and{" "}
            <ExternalLink href={links.privacy} className="underline">
              Privacy Policy
            </ExternalLink>
            .
          </label>
        </div>
        <p
          id={`${id}-agree-error`}
          aria-live="polite"
          className="flex items-center gap-1.5 text-caption font-medium text-error empty:hidden"
        >
          {errors.agreed && (
            <>
              <TriangleAlert aria-hidden className="size-3.5" />
              {errors.agreed}
            </>
          )}
        </p>
      </div>
      <Turnstile key={attempt} theme="light" onToken={setTurnstileToken} />
      <Problem>{problem}</Problem>
      <Button type="submit" disabled={busy}>
        Create sign-in and join
      </Button>
      <p className="text-center text-body-small text-text-secondary">
        Already have a Linnium sign-in?{" "}
        <TextButton asChild>
          <Link
            href={`/sign-in?next=${encodeURIComponent(`/invite/${encodeURIComponent(token)}`)}`}
          >
            Sign in to accept
          </Link>
        </TextButton>
      </p>
    </form>
  );
}

const methods = [
  {
    id: "passkey",
    title: "Passkey",
    detail: "Use Face ID, Touch ID or your device PIN. Fastest.",
    button: "Set up passkey",
  },
  {
    id: "app",
    title: "Authenticator app",
    detail: "Codes from an app like 1Password or Google Authenticator.",
    // TODO(copy): Figma only shows the passkey button.
    button: "Set up authenticator app",
  },
  {
    id: "text",
    title: "Text message",
    detail: "A code sent to your phone. Least secure.",
    button: "Set up text message",
  },
] as const;

/** Figma 53:6057. Mock only: "Set up" moves on without setting anything up. */
function ProtectSignIn({ invite }: { invite: Invite }) {
  const [method, setMethod] = useState<(typeof methods)[number]>(methods[0]);
  // The form that had focus is gone.
  useEffect(() => document.getElementById("invite-title")?.focus(), []);
  return (
    <>
      <ShieldCheck aria-hidden className="mx-2.5 size-5 text-text-primary" />
      <InviteTitle title="Protect your sign-in">
        Two-step verification asks for a code or passkey when you sign in on a
        new device. {invite.businessName}{" "}
        {invite.requireTwoStep ? "requires" : "recommends"} it.
      </InviteTitle>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">How to protect your sign-in</legend>
        {methods.map((item) => (
          <RadioCard
            key={item.id}
            name="method"
            value={item.id}
            checked={method === item}
            onSelect={() => setMethod(item)}
            title={item.title}
            badge={
              item.id === "passkey" && <Badge tone="success">Recommended</Badge>
            }
            detail={item.detail}
          />
        ))}
      </fieldset>
      <Button onClick={() => finish(invite)}>{method.button}</Button>
      {!invite.requireTwoStep && (
        <>
          <Button variant="ghost" onClick={() => finish(invite)}>
            Skip for now
          </Button>
          <p className="text-caption text-text-secondary">
            You can turn it on later in Security.
          </p>
        </>
      )}
    </>
  );
}

/**
 * For someone who is already signed in, including after "Sign in to accept".
 * TODO(copy): this screen is not drawn.
 */
export function JoinWithSession({
  token,
  invite,
  signedInAs,
}: {
  token: string;
  invite: Invite;
  signedInAs: string;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { signOut, pending } = useSignOut();
  const matches = signedInAs.toLowerCase() === invite.email.toLowerCase();

  async function join() {
    setBusy(true);
    const failed = await post("join", { token });
    if (!failed) return finish(invite);
    setProblem(failed);
    setBusy(false);
  }
  return (
    <InviteCard>
      <InvitedBy invite={invite} />
      <InviteTitle title={`Join ${invite.businessName}`}>
        {matches
          ? `You’re signed in as ${signedInAs}. ${invite.businessName} will be added to your Linnium account.`
          : `You’re signed in as ${signedInAs}, but this invite is for ${invite.email}. Sign out, then open the link again.`}
      </InviteTitle>
      <Problem>{problem}</Problem>
      {matches ? (
        <Button disabled={busy} onClick={() => void join()}>
          Join
        </Button>
      ) : (
        <Button variant="secondary" disabled={pending} onClick={signOut}>
          Sign out
        </Button>
      )}
    </InviteCard>
  );
}

export function AskToResend({ token, name }: { token: string; name: string }) {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  async function ask() {
    setState("busy");
    const failed = await post("resend", { token });
    setProblem(failed);
    setState(failed ? "idle" : "sent");
  }
  return (
    <>
      <div role="status" className="empty:hidden">
        {state === "sent" && (
          // TODO(copy): Figma has no wording for after the request.
          <Note tone="success">
            We asked {name}. Watch your email for a new link.
          </Note>
        )}
      </div>
      <Problem>{problem}</Problem>
      {state !== "sent" && (
        <Button disabled={state === "busy"} onClick={() => void ask()}>
          Ask {name} to resend
        </Button>
      )}
    </>
  );
}
