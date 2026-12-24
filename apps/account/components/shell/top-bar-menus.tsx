"use client";

import {
  markNotificationsRead,
  type Notification,
} from "@linnium/api-client/account";
import { urls } from "@linnium/config/urls";
import {
  Avatar,
  Badge,
  cn,
  ErrorState,
  Loading,
  Logo,
  PopoverClose,
  PopoverContent,
  RepyxMark,
  Search,
  Skeleton,
  TextButton,
  useToast,
} from "@linnium/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Bell,
  Building,
  Check,
  ChevronRight,
  History,
  LifeBuoy,
  LogOut,
  Mail,
  Plus,
  ShieldCheck,
  Sparkle,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { appConfig } from "@linnium/config/app-config";
import { useBusiness } from "@/components/business-provider";
import { ExternalLink } from "@/components/external";
import { hostOf, links } from "@/lib/links";
import { keys, useNotifications, useProducts } from "@/lib/queries";
import { useTodo } from "@/lib/todo";
import { MenuRow } from "./menu-row";
import { useSignOut } from "./sign-out";

const External = () => (
  <ArrowUpRight aria-hidden className="size-5 shrink-0 text-text-secondary" />
);

/** Product switcher */
export function ProductSwitcherContent() {
  const rowClass =
    "flex items-center gap-3 rounded-lg p-3 field-focus hover:bg-surface-hover";
  return (
    <PopoverContent label="Switch product" className="w-85">
      <div className="overflow-y-auto">
        <div className="px-1 pt-3.5 pb-2">
          <p className="px-3 pb-1 text-label text-text-secondary">Switch to</p>
          <PopoverClose asChild>
            <ExternalLink href={links.repyx} className={rowClass}>
              <RepyxMark />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body font-medium text-text-primary">
                  Repyx
                </span>
                <span className="text-caption text-text-secondary">
                  {hostOf(links.repyx)}
                </span>
              </span>
              <External />
            </ExternalLink>
          </PopoverClose>
          <PopoverClose asChild>
            <Link
              href="/"
              className={cn(rowClass, "bg-surface-hover")}
              aria-current="true"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-black">
                <Logo variant="holding-icon-on-dark" height={22} alt="" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body font-medium text-text-primary">
                  Linnium account
                </span>
                <span className="text-caption text-text-secondary">
                  Billing, team and security · You are here
                </span>
              </span>
              <Check aria-hidden className="size-5 text-navy" />
            </Link>
          </PopoverClose>
        </div>
        <div className="border-t border-border px-4 pt-4 pb-4">
          <p className="pb-1.5 text-label text-text-secondary">
            More from Linnium
          </p>
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-border-strong text-text-secondary">
              <Plus aria-hidden className="size-5" />
            </span>
            <p className="text-body-small text-text-secondary">
              New products will show up here when they launch, ready to use with
              this sign-in.
            </p>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between border-t border-border bg-surface-subtle px-4 py-3">
        <PopoverClose asChild>
          <TextButton asChild>
            <Link href="/products">Manage products</Link>
          </TextButton>
        </PopoverClose>
        <span className="text-caption text-text-secondary max-lg:hidden">
          Esc to close
        </span>
      </div>
    </PopoverContent>
  );
}

const notificationLooks: Record<
  Notification["type"],
  { icon: LucideIcon; tile: string; href: string }
> = {
  "card-expiring": {
    icon: TriangleAlert,
    tile: "bg-warning-bg text-warning",
    href: "/billing",
  },
  "new-device": {
    icon: ShieldCheck,
    tile: "bg-info-bg text-info",
    href: "/security",
  },
  invite: { icon: Mail, tile: "text-text-secondary", href: "/team" },
  invoice: {
    icon: Check,
    tile: "bg-success-bg text-success",
    href: "/billing",
  },
  new: { icon: Sparkle, tile: "text-text-secondary", href: "/products" },
};

function NotificationRow({ item }: { item: Notification }) {
  const { dates } = useBusiness();
  const { icon: Icon, tile, href } = notificationLooks[item.type];
  return (
    <li className="border-b border-border last:border-b-0">
      <PopoverClose asChild>
        <Link
          href={href}
          className={cn(
            "flex gap-3 px-4 py-3 field-focus hover:bg-surface-hover",
            !item.read && "bg-surface-page",
          )}
        >
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full",
              tile,
            )}
          >
            <Icon aria-hidden className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-body-small font-medium text-text-primary">
              {item.title}
            </span>
            <span className="text-caption text-text-secondary">
              {item.body}
            </span>
            <span className="text-caption text-text-secondary">
              {dates.when(item.at)}
            </span>
          </span>
          {!item.read && (
            <span className="mt-1 size-2 shrink-0 rounded-full bg-navy">
              <span className="sr-only">Unread</span>
            </span>
          )}
        </Link>
      </PopoverClose>
    </li>
  );
}

/** Menu / Notifications. Account alerts only, never gym activity. */
export function NotificationsContent() {
  const { business } = useBusiness();
  const queryClient = useQueryClient();
  const toast = useToast();
  const todo = useTodo();
  const { data, error, isPending, refetch } = useNotifications();
  const items = data?.notifications ?? [];
  const unread = items.filter(({ read }) => !read);
  const earlier = items.filter(({ read }) => read);

  const markRead = useMutation({
    mutationFn: () => markNotificationsRead(business.id),
    onSuccess: (next) =>
      queryClient.setQueryData(keys.notifications(business.id), next),
    onError: () =>
      toast({
        tone: "error",
        title: "Couldn’t save notifications",
        detail: "Nothing was changed. Check your connection and try again.",
      }),
  });

  return (
    <PopoverContent label="Notifications" className="w-95 rounded-field">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-3">
        <h2 className="text-card-title text-text-primary">Notifications</h2>
        {unread.length > 0 && <Badge>{unread.length} new</Badge>}
        {unread.length > 0 && (
          <TextButton
            className="ml-auto"
            disabled={markRead.isPending}
            onClick={() => markRead.mutate()}
          >
            Mark all read
          </TextButton>
        )}
      </div>
      <div className="min-h-0 overflow-y-auto">
        {isPending ? (
          <Loading
            label="Loading notifications"
            className="flex flex-col gap-3 p-4"
          >
            <Skeleton className="w-50" />
            <Skeleton className="w-75" />
            <Skeleton className="w-50" />
          </Loading>
        ) : error ? (
          <ErrorState
            className="py-6"
            actions={
              <TextButton onClick={() => void refetch()}>Try again</TextButton>
            }
          />
        ) : items.length === 0 ? (
          <p className="px-4 py-8 text-center text-body-small text-text-secondary">
            {/* TODO(copy): no empty state is designed for this menu. */}
            No notifications yet.
          </p>
        ) : (
          <>
            <ul>
              {unread.map((item) => (
                <NotificationRow key={item.id} item={item} />
              ))}
            </ul>
            {earlier.length > 0 && (
              <>
                <h3
                  className={cn(
                    "border-b border-border px-4 pt-2.5 pb-1 text-label text-text-secondary",
                    unread.length > 0 && "border-t",
                  )}
                >
                  Earlier
                </h3>
                <ul>
                  {earlier.map((item) => (
                    <NotificationRow key={item.id} item={item} />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between border-t border-border bg-surface-subtle px-4 py-2.5">
        <TextButton onClick={todo("Notification settings", "needs a design")}>
          Notification settings
        </TextButton>
        <PopoverClose asChild>
          <TextButton asChild>
            <Link href="/activity">
              View all in Activity
              <ChevronRight aria-hidden />
            </Link>
          </TextButton>
        </PopoverClose>
      </div>
    </PopoverContent>
  );
}

/** Menu / Profile */
export function ProfileContent({
  onSwitchBusiness,
}: {
  onSwitchBusiness: () => void;
}) {
  const { me } = useBusiness();
  const todo = useTodo();
  const { signOut, pending } = useSignOut();
  const switching = useRef(false);
  return (
    <PopoverContent
      label="Your profile"
      className="w-70 rounded-field"
      onCloseAutoFocus={(event) => {
        // The next menu takes the focus, so it must not go back to the avatar.
        if (!switching.current) return;
        switching.current = false;
        event.preventDefault();
        onSwitchBusiness();
      }}
    >
      <div className="overflow-y-auto">
        <div className="flex items-center gap-3 border-b border-border px-3.5 py-3">
          <Avatar name={me.name} size="large" />
          <div className="flex min-w-0 flex-col">
            <p className="truncate text-body-small font-medium text-text-primary">
              {me.name}
            </p>
            <p className="truncate text-caption text-text-secondary">
              {me.email}
            </p>
          </div>
        </div>
        <div className="py-1.5">
          <PopoverClose asChild>
            <MenuRow icon={ShieldCheck} asChild>
              <Link href="/security">Your sign-in and security</Link>
            </MenuRow>
          </PopoverClose>
          <PopoverClose asChild>
            <MenuRow
              icon={Bell}
              onClick={todo("Notification settings", "needs a design")}
            >
              Notification settings
            </MenuRow>
          </PopoverClose>
          {me.businesses.length > 1 && (
            <PopoverClose asChild>
              <MenuRow
                icon={Building}
                onClick={() => {
                  switching.current = true;
                }}
                trailing={
                  <span className="text-caption text-text-secondary">
                    {me.businesses.length}
                  </span>
                }
              >
                Switch business
              </MenuRow>
            </PopoverClose>
          )}
          <PopoverClose asChild>
            <MenuRow icon={LifeBuoy} trailing={<External />} asChild>
              <ExternalLink href={links.helpCenter}>
                Help and support
              </ExternalLink>
            </MenuRow>
          </PopoverClose>
        </div>
        <div className="border-t border-border py-1.5">
          <MenuRow
            icon={LogOut}
            tone="danger"
            disabled={pending}
            onClick={signOut}
          >
            Sign out
          </MenuRow>
        </div>
      </div>
      <p className="shrink-0 border-t border-border bg-surface-subtle px-3.5 py-2.5 text-caption text-text-secondary">
        Signed in to {hostOf(urls.account)}
      </p>
    </PopoverContent>
  );
}

/** Menu / Help */
export function HelpContent() {
  const { me, business } = useBusiness();
  const todo = useTodo();
  const { data } = useProducts();
  const operational = data?.products.every((product) => product.operational);
  return (
    <PopoverContent label="Help" className="w-85 rounded-field">
      <div className="overflow-y-auto">
        <div className="flex flex-col gap-2.5 border-b border-border px-3.5 pt-3 pb-3">
          <h2 className="text-card-title text-text-primary">
            How can we help?
          </h2>
          <form
            role="search"
            action={links.helpCenter}
            target="_blank"
            rel="noopener"
          >
            <Search name="q" label="Search help articles" className="w-full" />
          </form>
        </div>
        <div className="py-1.5">
          <PopoverClose asChild>
            <MenuRow icon={LifeBuoy} trailing={<External />} asChild>
              <ExternalLink href={links.helpCenter}>Help center</ExternalLink>
            </MenuRow>
          </PopoverClose>
          <PopoverClose asChild>
            <MenuRow icon={Mail} asChild>
              <ExternalLink href={links.support}>
                Contact support
                <span className="block text-caption font-normal text-text-secondary">
                  Usually within {appConfig.support.startWithinHours} hours on
                  business days
                </span>
              </ExternalLink>
            </MenuRow>
          </PopoverClose>
          <PopoverClose asChild>
            <MenuRow
              icon={History}
              trailing={
                operational && <Badge tone="success">Operational</Badge>
              }
              onClick={todo("System status", "needs a link")}
            >
              System status
            </MenuRow>
          </PopoverClose>
          <PopoverClose asChild>
            <MenuRow
              icon={Sparkle}
              trailing={<External />}
              onClick={todo("What’s new", "needs a link")}
            >
              What’s new
            </MenuRow>
          </PopoverClose>
        </div>
      </div>
      <p className="shrink-0 border-t border-border bg-surface-subtle px-3.5 py-2.5 text-caption text-text-secondary">
        Support will see you’re {me.name} at {business.name}, so you won’t have
        to explain your account.
      </p>
    </PopoverContent>
  );
}
