"use client";

import { Button, IconButton } from "@linnium/ui";
import { CircleCheck, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { ExternalLink } from "@/components/external";
import { links } from "@/lib/links";

function Step({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="flex min-h-10 items-center gap-2 rounded-md bg-nav-raised py-1 pr-1.5 pl-2.5 text-body-small text-text-on-dark">
      <span
        aria-hidden
        className="size-4 rounded-full border-[1.5px] border-text-on-dark-muted"
      />
      <span className="flex-1">{label}</span>
      {children}
    </li>
  );
}

/** Figma 53:6253. The first page after someone accepts an invite. */
export function Welcome() {
  const { me, business } = useBusiness();
  const [open, setOpen] = useState(true);
  if (!open) return null;

  function dismiss() {
    setOpen(false);
    // So a reload does not bring it back.
    window.history.replaceState(null, "", "/");
  }
  return (
    <section
      aria-labelledby="welcome"
      className="relative flex flex-col gap-3 rounded-xl bg-nav-bg px-4 py-4 on-dark lg:flex-row lg:items-center lg:px-6"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1 max-lg:pr-10">
        <h2 id="welcome" className="text-section-title text-text-on-dark">
          Welcome to {business.name}, {me.name.split(" ")[0]}
        </h2>
        <p className="text-body-small text-text-on-dark-muted">
          {/* TODO(copy): the short version is for while two-step setup has no
              page to open. */}
          {links.signInSettings
            ? "You’re in. Two quick things and you’re set."
            : "You’re in. Open Repyx to get started."}
        </p>
      </div>
      <ul className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <li className="flex min-h-10 items-center gap-2 rounded-md bg-nav-raised px-2.5 text-body-small text-text-on-dark-muted">
          <CircleCheck aria-hidden className="size-4 text-teal" />
          Sign-in created
        </li>
        {links.signInSettings && (
          <Step label="Two-step">
            <Button asChild size="small" variant="secondary">
              <ExternalLink href={links.signInSettings}>Set up</ExternalLink>
            </Button>
          </Step>
        )}
        {business.access && (
          <Step label="Open Repyx">
            <Button asChild size="small" variant="secondary">
              <ExternalLink href={links.repyx}>Open</ExternalLink>
            </Button>
          </Step>
        )}
      </ul>
      <IconButton
        label="Close"
        onClick={dismiss}
        className="text-text-on-dark-muted hover:bg-nav-raised max-lg:absolute max-lg:top-1 max-lg:right-1"
      >
        <X aria-hidden />
      </IconButton>
    </section>
  );
}
