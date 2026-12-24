"use client";

import { ApiError } from "@linnium/api-client/client";
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  Logo,
  Skeleton,
} from "@linnium/ui";
import { Building } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { BusinessProvider } from "@/components/business-provider";
import { useDesktop } from "@/lib/use-desktop";
import { DialogsProvider } from "@/components/dialogs/provider";
import { SearchDialog } from "./search-dialog";
import { Sidebar } from "./sidebar";
import { TabBar } from "./tab-bar";
import { MobileBars, TopBar, type ShellMenu } from "./top-bar";

/** The dark frame alone, while we find out who is signed in. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh max-lg:flex-col">
      <div className="flex h-14 shrink-0 items-center bg-nav-bg px-4 lg:h-auto lg:w-62 lg:items-start lg:px-6 lg:pt-5">
        <Logo
          variant="linnium-on-dark"
          height={28.8}
          className="max-lg:h-5.5 max-lg:w-auto"
        />
      </div>
      <main className="flex-1">{children}</main>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <BusinessProvider
      loading={
        <Frame>
          <Loading
            label="Loading your account"
            className="flex flex-col gap-4 px-4 pt-6 lg:px-8 lg:pt-23"
          >
            <Skeleton className="h-6 w-50" />
            <Skeleton className="w-75" />
          </Loading>
        </Frame>
      }
      failed={(error, retry) => (
        <Frame>
          <ErrorState
            requestId={error instanceof ApiError ? error.requestId : undefined}
            className="pt-30"
            actions={
              <Button size="small" variant="secondary" onClick={retry}>
                Try again
              </Button>
            }
          />
        </Frame>
      )}
      none={
        <Frame>
          {/* TODO(copy): nothing is designed for a person with no business. */}
          <EmptyState icon={Building} title="No business yet" className="pt-30">
            Your sign-in works, but it is not linked to a business.
          </EmptyState>
        </Frame>
      }
    >
      <DialogsProvider>
        <SignedIn>{children}</SignedIn>
      </DialogsProvider>
    </BusinessProvider>
  );
}

function SignedIn({ children }: { children: ReactNode }) {
  const desktop = useDesktop();
  const [open, setOpen] = useState<ShellMenu | null>(null);
  const state = { open, setOpen };

  useEffect(() => {
    if (!desktop) return;
    function onKeyDown(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setOpen((current) => (current === "search" ? null : "search"));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [desktop]);

  const main = (
    <main id="main" tabIndex={-1} className="flex-1 outline-none">
      {children}
    </main>
  );
  const skip = (
    <a
      href="#main"
      className="sr-only z-60 rounded-md bg-surface-card px-4 py-2 text-button text-navy focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
    >
      Skip to content
    </a>
  );

  if (!desktop) {
    return (
      <div className="flex min-h-dvh flex-col">
        {skip}
        <MobileBars state={state} />
        {main}
        <TabBar state={state} />
      </div>
    );
  }
  return (
    <div className="flex min-h-dvh">
      {skip}
      <Sidebar
        switcherOpen={open === "business"}
        onSwitcherOpenChange={(next) => setOpen(next ? "business" : null)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar state={state} />
        {main}
      </div>
      <SearchDialog
        open={open === "search"}
        onOpenChange={(next) => setOpen(next ? "search" : null)}
      />
    </div>
  );
}
