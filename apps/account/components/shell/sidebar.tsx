"use client";

import {
  Avatar,
  cn,
  IconButton,
  Logo,
  Popover,
  PopoverTrigger,
} from "@linnium/ui";
import { ChevronsUpDown, LifeBuoy, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBusiness } from "@/components/business-provider";
import { ExternalLink } from "@/components/external";
import { links } from "@/lib/links";
import {
  BusinessSwitcherContent,
  BusinessTile,
  describeBusiness,
} from "./business-switcher";
import { isCurrent, navGroups, visibleGroups, type NavItem } from "./nav";
import { useSignOut } from "./sign-out";

const itemClass =
  "flex h-9 items-center gap-3 rounded-md px-3 text-nav transition-colors duration-100";
const idleClass =
  "text-text-on-dark-muted hover:bg-nav-raised hover:text-text-on-dark";

function SidebarLink({ item, count }: { item: NavItem; count?: number }) {
  const current = isCurrent(item.href, usePathname());
  return (
    <Link
      href={item.href}
      aria-current={current ? "page" : undefined}
      className={cn(
        itemClass,
        current ? "bg-nav-raised text-text-on-dark" : idleClass,
      )}
    >
      <item.icon
        aria-hidden
        className={cn("size-5 shrink-0", current && "text-teal")}
      />
      <span className="flex-1">{item.label}</span>
      {!!count && (
        <span className="rounded-full bg-nav-border px-1.5 py-0.5 text-caption font-normal text-text-on-dark">
          {count}
          <span className="sr-only"> pending</span>
        </span>
      )}
    </Link>
  );
}

export function Sidebar({
  switcherOpen,
  onSwitcherOpenChange,
}: {
  switcherOpen: boolean;
  onSwitcherOpenChange: (open: boolean) => void;
}) {
  const { me, business, canSee } = useBusiness();
  const { signOut, pending } = useSignOut();
  return (
    <aside className="sticky top-0 flex h-dvh w-62 shrink-0 flex-col overflow-y-auto bg-nav-bg px-4 pt-5 pb-4 on-dark">
      <Link
        href="/"
        aria-label="Linnium account overview"
        className="mb-5 ml-2 self-start rounded-xs"
      >
        <Logo variant="linnium-on-dark" height={28.8} alt="" />
      </Link>
      <Popover open={switcherOpen} onOpenChange={onSwitcherOpenChange}>
        <PopoverTrigger className="flex shrink-0 items-center gap-2.5 rounded-lg border border-nav-border bg-nav-raised p-2.5 text-left">
          <BusinessTile
            name={business.name}
            className="size-8 rounded-md bg-nav-border font-semibold"
          />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body leading-snug font-medium text-text-on-dark">
              {business.name}
            </span>
            <span className="truncate text-caption text-text-on-dark-muted">
              {describeBusiness(business)}
            </span>
          </span>
          <ChevronsUpDown
            aria-hidden
            className="size-5 shrink-0 text-text-on-dark-muted"
          />
          <span className="sr-only">Switch business</span>
        </PopoverTrigger>
        <BusinessSwitcherContent />
      </Popover>
      <nav aria-label="Main" className="flex flex-col">
        {visibleGroups(navGroups, canSee).map((group) => (
          <div key={group.label} className="pt-6">
            <h2 className="pb-2 pl-3 text-label text-text-on-dark-muted">
              {group.label}
            </h2>
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <SidebarLink
                    item={item}
                    count={
                      item.href === "/team"
                        ? business.pendingInviteCount
                        : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-auto flex flex-col pt-6">
        <ExternalLink
          href={links.helpCenter}
          className={cn(itemClass, idleClass)}
        >
          <LifeBuoy aria-hidden className="size-5 shrink-0" />
          Help and support
        </ExternalLink>
        <div className="flex items-center gap-2.5 border-t border-nav-border pt-3.5 pl-2">
          <Avatar name={me.name} />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate text-body-small text-text-on-dark">
              {me.name}
            </p>
            <p className="truncate text-caption text-text-on-dark-muted">
              {me.email}
            </p>
          </div>
          <IconButton
            label="Sign out"
            disabled={pending}
            onClick={signOut}
            className="-mr-1.5 -ml-2.5 text-text-on-dark-muted hover:bg-nav-raised hover:text-text-on-dark"
          >
            <LogOut aria-hidden />
          </IconButton>
        </div>
      </div>
    </aside>
  );
}
