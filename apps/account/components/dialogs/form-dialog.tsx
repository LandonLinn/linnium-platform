"use client";

import { ApiError } from "@linnium/api-client/client";
import {
  Alert,
  Button,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  TextButton,
} from "@linnium/ui";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps, FormEvent, ReactNode } from "react";
import { useCenteredDialogs } from "@/lib/use-desktop";

// TODO(copy): Figma has no wording for these answers from the backend.
const reasons: Record<string, string> = {
  "already-invited":
    "Someone on this list is already on the team or has an invite.",
  "name-taken": "Another role already has this name. Pick a different one.",
  forbidden: "Your role can’t do this. Ask the owner.",
};

/** Said inside the dialog, because a toast behind it could not be reached. */
function SaveError({ error, what }: { error: Error | null; what: string }) {
  if (!error) return null;
  const reason = error instanceof ApiError ? reasons[error.code] : undefined;
  return (
    <Alert live tone="error" title={`Couldn’t save ${what}`}>
      {reason ?? "Nothing was changed. Check your connection and try again."}
    </Alert>
  );
}

type Shared = {
  title: string;
  /** What failed to save, for the error: "the card". */
  what: string;
  error: Error | null;
  pending: boolean;
  disabled?: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submit: string;
  hint?: ReactNode;
  children?: ReactNode;
};

/** A form. Centered on desktop, full screen with a Cancel bar on phones. */
export function FormDialog({
  title,
  mobileTitle = title,
  description,
  mobileDescription = description,
  size,
  mark,
  what,
  error,
  pending,
  disabled,
  onSubmit,
  submit,
  hint,
  mobileHint = hint,
  aboveSubmit,
  children,
}: Shared & {
  mobileTitle?: string;
  description?: ReactNode;
  mobileDescription?: ReactNode;
  size?: ComponentProps<typeof DialogContent>["size"];
  mark?: ReactNode;
  mobileHint?: ReactNode;
  /** Stays in view over the button on phones, such as the amount due. */
  aboveSubmit?: ReactNode;
}) {
  const centered = useCenteredDialogs();
  const button = (
    <Button type="submit" disabled={pending || disabled}>
      {submit}
    </Button>
  );
  const undescribed = !(centered ? description : mobileDescription) && {
    "aria-describedby": undefined,
  };
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending && !disabled) onSubmit(event);
  }

  if (centered) {
    return (
      <DialogContent size={size} {...undescribed}>
        <form noValidate onSubmit={handleSubmit} className="contents">
          <DialogHeader title={title} description={description} mark={mark} />
          <DialogBody>
            {children}
            <SaveError error={error} what={what} />
          </DialogBody>
          <DialogFooter hint={hint}>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            {button}
          </DialogFooter>
        </form>
      </DialogContent>
    );
  }
  return (
    <DialogContent {...undescribed}>
      <form noValidate onSubmit={handleSubmit} className="contents">
        <div className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-border px-4">
          <DialogClose asChild>
            <TextButton className="justify-self-start text-body">
              Cancel
            </TextButton>
          </DialogClose>
          <DialogTitle className="text-card-title text-text-primary">
            {mobileTitle}
          </DialogTitle>
        </div>
        <DialogBody className="gap-4 px-4 pt-4">
          {mark ? (
            <div className="flex items-center gap-3">
              {mark}
              {mobileDescription}
            </div>
          ) : (
            mobileDescription && (
              <DialogDescription className="text-body-small text-text-secondary">
                {mobileDescription}
              </DialogDescription>
            )
          )}
          {children}
          <SaveError error={error} what={what} />
        </DialogBody>
        <div className="flex shrink-0 flex-col gap-2.5 border-t border-border px-4 pt-3 pb-[max(var(--spacing)*5,env(safe-area-inset-bottom))]">
          {aboveSubmit}
          {button}
          {mobileHint && (
            <p className="text-center text-caption text-text-secondary">
              {mobileHint}
            </p>
          )}
        </div>
      </form>
    </DialogContent>
  );
}

/** A short question. Names the exact thing and says what happens next. */
export function ConfirmDialog({
  title,
  description,
  leading,
  icon,
  what,
  error,
  pending,
  disabled,
  onSubmit,
  submit,
  cancel = "Cancel",
  danger = false,
  hint,
  children,
}: Shared & {
  description: ReactNode;
  leading: NonNullable<ComponentProps<typeof DialogHeader>["leading"]>;
  icon?: LucideIcon;
  cancel?: string;
  /** Takes something away, so Cancel is the calmer choice. */
  danger?: boolean;
}) {
  const centered = useCenteredDialogs();
  return (
    <DialogContent size="confirm" mobile="sheet">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!pending && !disabled) onSubmit(event);
        }}
        className="contents"
      >
        <DialogHeader
          title={title}
          description={description}
          leading={leading}
          icon={icon}
        />
        <DialogBody className="max-md:px-4">
          {children}
          <SaveError error={error} what={what} />
        </DialogBody>
        <DialogFooter hint={centered && hint} className="max-md:px-4">
          <DialogClose asChild>
            <Button variant={danger && centered ? "secondary" : "ghost"}>
              {cancel}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            variant={danger ? "danger" : "primary"}
            disabled={pending || disabled}
          >
            {submit}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

/** What happens afterwards, one line each. */
export function Consequences({ items }: { items: [LucideIcon, string][] }) {
  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {items.map(([Icon, text]) => (
        <li
          key={text}
          className="flex items-center gap-2.5 px-3.5 py-2.5 text-body-small text-text-primary"
        >
          <Icon aria-hidden className="size-5 shrink-0 text-text-secondary" />
          {text}
        </li>
      ))}
    </ul>
  );
}

/** Gray box of labels and values, such as a price breakdown. */
export function Breakdown({
  rows,
}: {
  rows: { label: ReactNode; value: ReactNode; strong?: boolean }[];
}) {
  return (
    <dl className="divide-y divide-border rounded-lg bg-surface-subtle text-body-small">
      {rows.map(({ label, value, strong }, index) => (
        <div
          key={index}
          className={`flex justify-between gap-3 px-3 py-2.5 ${strong ? "font-medium" : ""}`}
        >
          <dt className={strong ? "text-text-primary" : "text-text-secondary"}>
            {label}
          </dt>
          <dd className="text-right font-medium text-text-primary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
