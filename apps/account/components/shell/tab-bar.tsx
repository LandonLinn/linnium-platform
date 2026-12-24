"use client";

import {
  Avatar,
  cn,
  Dialog,
  DialogClose,
  DialogTitle,
  DialogTrigger,
  SheetContent,
} from "@linnium/ui";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Ellipsis,
  LifeBuoy,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { ExternalLink } from "@/components/external";
import { links } from "@/lib/links";
import { MenuRow } from "./menu-row";
import { isCurrent, mobileNav, type NavItem } from "./nav";
import { useSignOut } from "./sign-out";
import type { MenuState } from "./top-bar";

const tabClass =
  "flex min-h-11 w-full flex-col items-center gap-1 rounded-sm pt-1 text-caption";

function TabContent({
  icon: Icon,
  label,
  current,
}: {
  icon: LucideIcon;
  label: string;
  current: boolean;
}) {
  return (
    <>
      <Icon aria-hidden className={cn("size-5", current && "text-teal")} />
      {label}
    </>
  );
}

const tabTone = (current: boolean) =>
  current ? "font-medium text-text-on-dark" : "text-text-on-dark-muted";

/** Mobile / Tab bar, with the More sheet. */
export function TabBar({ state }: { state: MenuState }) {
  const pathname = usePathname();
  const { tabs, more } = mobileNav(useBusiness().canSee);
  const inMore = !tabs.some(({ href }) => isCurrent(href, pathname));
  return (
    <nav
      aria-label="Main"
      className="sticky bottom-0 z-20 mt-auto shrink-0 bg-nav-bg px-2 pt-2 pb-[max(var(--spacing)*3,env(safe-area-inset-bottom))] on-dark"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((tab) => {
          const current = isCurrent(tab.href, pathname);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={cn(tabClass, tabTone(current))}
              >
                <TabContent {...tab} current={current} />
              </Link>
            </li>
          );
        })}
        <li>
          <Dialog
            open={state.open === "more"}
            onOpenChange={(open) => state.setOpen(open ? "more" : null)}
          >
            <DialogTrigger className={cn(tabClass, tabTone(inMore))}>
              <TabContent icon={Ellipsis} label="More" current={inMore} />
            </DialogTrigger>
            <MoreSheet pathname={pathname} groups={more} />
          </Dialog>
        </li>
      </ul>
    </nav>
  );
}

function MoreGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-border py-1.5">
      <h3 className="px-4 pt-2 pb-1 text-label text-text-secondary">{label}</h3>
      {children}
    </section>
  );
}

const trailing = "size-5 shrink-0 text-text-secondary";

function MoreSheet({
  pathname,
  groups,
}: {
  pathname: string;
  groups: { label: string; items: NavItem[] }[];
}) {
  const { me, business } = useBusiness();
  const { signOut, pending } = useSignOut();
  return (
    <SheetContent aria-describedby={undefined}>
      <DialogTitle className="sr-only">More</DialogTitle>
      <div className="overflow-y-auto pb-4">
        <div className="flex items-center gap-3 px-4 pt-2 pb-3.5">
          <Avatar name={me.name} size="large" />
          <div className="flex min-w-0 flex-col">
            <p className="text-card-title text-text-primary">{me.name}</p>
            <p className="truncate text-caption text-text-secondary">
              {me.email} &nbsp;·&nbsp; {business.roleName}
            </p>
          </div>
        </div>
        {groups.map((group) => (
          <MoreGroup key={group.label} label={group.label}>
            {group.items.map((item) => {
              const current = isCurrent(item.href, pathname);
              return (
                <DialogClose key={item.href} asChild>
                  <MenuRow
                    size="sheet"
                    icon={item.icon}
                    current={current}
                    trailing={
                      current ? (
                        <Check aria-hidden className="size-5 text-navy" />
                      ) : (
                        <ChevronRight aria-hidden className={trailing} />
                      )
                    }
                    asChild
                  >
                    <Link href={item.href}>{item.label}</Link>
                  </MenuRow>
                </DialogClose>
              );
            })}
          </MoreGroup>
        ))}
        <MoreGroup label="More">
          <DialogClose asChild>
            <MenuRow
              size="sheet"
              icon={LifeBuoy}
              trailing={<ArrowUpRight aria-hidden className={trailing} />}
              asChild
            >
              <ExternalLink href={links.helpCenter}>
                Help and support
              </ExternalLink>
            </MenuRow>
          </DialogClose>
          <MenuRow
            size="sheet"
            icon={LogOut}
            tone="danger"
            disabled={pending}
            onClick={signOut}
          >
            Sign out
          </MenuRow>
        </MoreGroup>
      </div>
    </SheetContent>
  );
}
