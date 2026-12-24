"use client";

import {
  Avatar,
  cn,
  IconButton,
  Logo,
  Popover,
  PopoverTrigger,
} from "@linnium/ui";
import { Bell, ChevronsUpDown, Grip, LifeBuoy, SearchIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { useInvoice, useNotifications } from "@/lib/queries";
import {
  BusinessSwitcherContent,
  BusinessTile,
  describeBusiness,
} from "./business-switcher";
import { isCurrent, pages } from "./nav";
import { shortcutLabel } from "./shortcut";
import {
  HelpContent,
  NotificationsContent,
  ProductSwitcherContent,
  ProfileContent,
} from "./top-bar-menus";

export type ShellMenu =
  | "products"
  | "notifications"
  | "help"
  | "profile"
  | "business"
  | "search"
  | "more";

export type MenuState = {
  open: ShellMenu | null;
  setOpen: (menu: ShellMenu | null) => void;
};

function BarMenu({
  menu,
  state,
  trigger,
  children,
}: {
  menu: ShellMenu;
  state: MenuState;
  trigger: ReactNode;
  children: ReactNode;
}) {
  return (
    <Popover
      open={state.open === menu}
      onOpenChange={(open) => state.setOpen(open ? menu : null)}
    >
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      {children}
    </Popover>
  );
}

/** The icon buttons both bars share. */
function BarActions({ state, dark }: { state: MenuState; dark: boolean }) {
  const { me } = useBusiness();
  const { data } = useNotifications();
  const unread = data?.notifications.filter(({ read }) => !read).length ?? 0;
  const button = dark
    ? "size-11 text-text-on-dark-muted hover:bg-nav-raised max-lg:size-11"
    : "size-9";
  return (
    <div className="flex shrink-0 items-center gap-1 max-lg:gap-0">
      <BarMenu
        menu="products"
        state={state}
        trigger={
          <IconButton label="Switch product" className={button}>
            <Grip aria-hidden />
          </IconButton>
        }
      >
        <ProductSwitcherContent />
      </BarMenu>
      <BarMenu
        menu="notifications"
        state={state}
        trigger={
          <IconButton
            label={unread ? `Notifications, ${unread} unread` : "Notifications"}
            className={button}
          >
            <span className="relative">
              <Bell aria-hidden />
              {unread > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute -top-px -right-0.5 rounded-full bg-error",
                    dark ? "size-2" : "size-1.5",
                  )}
                />
              )}
            </span>
          </IconButton>
        }
      >
        <NotificationsContent />
      </BarMenu>
      {!dark && (
        <BarMenu
          menu="help"
          state={state}
          trigger={
            <IconButton label="Help" className={button}>
              <LifeBuoy aria-hidden />
            </IconButton>
          }
        >
          <HelpContent />
        </BarMenu>
      )}
      <BarMenu
        menu="profile"
        state={state}
        trigger={
          <button
            type="button"
            aria-label="Your profile"
            className="flex size-11 items-center justify-center rounded-full lg:ml-2 lg:size-8"
          >
            <Avatar name={me.name} size={dark ? "small" : "medium"} />
          </button>
        }
      >
        <ProfileContent onSwitchBusiness={() => state.setOpen("business")} />
      </BarMenu>
    </div>
  );
}

function InvoiceCrumb({ id }: { id: string }) {
  const { canSee } = useBusiness();
  const { data } = useInvoice(decodeURIComponent(id), canSee("/billing"));
  return (
    <li
      aria-current="page"
      className="font-medium whitespace-nowrap text-text-primary"
    >
      {data?.number ?? "Invoice"}
    </li>
  );
}

/** Desktop. The account home page is called Overview in the breadcrumb. */
export function TopBar({ state }: { state: MenuState }) {
  const { business } = useBusiness();
  const pathname = usePathname();
  const page = pages.find(({ href }) => isCurrent(href, pathname));
  const invoiceId = /^\/billing\/invoices\/([^/]+)$/.exec(pathname)?.[1];
  const slash = (
    <li aria-hidden className="text-text-secondary">
      /
    </li>
  );
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-surface-card pr-6 pl-8">
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex items-center gap-2 text-body">
          <li className="truncate">
            <Link
              href="/"
              className="rounded-xs text-text-secondary hover:underline"
            >
              {business.name}
            </Link>
          </li>
          {page && (
            <>
              {slash}
              <li
                aria-current={invoiceId ? undefined : "page"}
                className="font-medium whitespace-nowrap text-text-primary"
              >
                {invoiceId ? (
                  <Link href={page.href} className="rounded-xs hover:underline">
                    {page.label}
                  </Link>
                ) : (
                  page.label
                )}
              </li>
            </>
          )}
          {invoiceId && (
            <>
              {slash}
              <InvoiceCrumb id={invoiceId} />
            </>
          )}
        </ol>
      </nav>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
        onClick={() => state.setOpen("search")}
        className="flex h-9 w-75 items-center gap-2 rounded-md border border-border bg-surface-subtle pr-2 pl-3 text-left text-body-small text-text-tertiary hover:border-border-strong"
      >
        <SearchIcon aria-hidden className="size-5 text-text-secondary" />
        <span className="flex-1 truncate">
          Search invoices, people, settings
        </span>
        <kbd className="rounded-xs border border-border bg-surface-card px-1.5 py-0.5 font-sans text-caption text-text-secondary">
          {shortcutLabel()}
        </kbd>
      </button>
      <BarActions state={state} dark={false} />
    </header>
  );
}

/** Mobile / Top bar and Mobile / Org bar */
export function MobileBars({ state }: { state: MenuState }) {
  const { business } = useBusiness();
  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between bg-nav-bg pr-2 pl-4 on-dark">
        <Link
          href="/"
          aria-label="Linnium account overview"
          className="rounded-xs"
        >
          <Logo variant="linnium-on-dark" height={22} alt="" />
        </Link>
        <BarActions state={state} dark />
      </header>
      <Popover
        open={state.open === "business"}
        onOpenChange={(open) => state.setOpen(open ? "business" : null)}
      >
        <PopoverTrigger className="flex h-14.5 shrink-0 items-center gap-2.5 border-b border-border bg-surface-card px-4 text-left field-focus">
          <BusinessTile name={business.name} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body-small font-medium text-text-primary">
              {business.name}
            </span>
            <span className="text-caption text-text-secondary">
              {describeBusiness(business)}
            </span>
          </span>
          <ChevronsUpDown aria-hidden className="size-5 text-text-secondary" />
          <span className="sr-only">Switch business</span>
        </PopoverTrigger>
        <BusinessSwitcherContent align="center" />
      </Popover>
    </>
  );
}
