"use client";

import type { Subscription } from "@linnium/api-client/account";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  cn,
  Logo,
  RepyxMark,
  Skeleton,
} from "@linnium/ui";
import {
  ArrowUpRight,
  ChevronRight,
  CreditCard,
  ShieldCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActivityText, ActorMark, areaNames } from "@/components/activity-text";
import { useBusiness } from "@/components/business-provider";
import { ExternalLink } from "@/components/external";
import { Page } from "@/components/page";
import {
  Async,
  Facts,
  RowsSkeleton,
  Section,
  SectionLink,
} from "@/components/section";
import { InvoiceBadge, SubscriptionBadge } from "@/components/status";
import { money, plural } from "@/lib/format";
import { hostOf, links } from "@/lib/links";
import { planCopy, planName } from "@/lib/plan-copy";
import {
  useActivity,
  useBilling,
  useInvoices,
  useProducts,
  useSecurity,
  useTeam,
} from "@/lib/queries";
import { useTodo } from "@/lib/todo";
import { useDesktop } from "@/lib/use-desktop";

export function Overview() {
  const { business, can } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  return (
    <Page
      title={business.name}
      description="Billing, people and security for every Linnium product you use."
      showStatus
      actions={
        desktop && (
          <>
            {can("team.invite") && (
              <Button variant="secondary" onClick={todo("Invite teammate")}>
                <UserPlus aria-hidden />
                Invite teammate
              </Button>
            )}
            <Button asChild>
              <ExternalLink href={links.repyx}>
                <ArrowUpRight aria-hidden />
                Open Repyx
              </ExternalLink>
            </Button>
          </>
        )
      }
    >
      {can("billing.view") && <CardExpiring />}
      <YourProducts />
      <Summaries />
      <div className="flex flex-col gap-4 lg:flex-row">
        <RecentActivity />
        {desktop && can("billing.view") && <RecentInvoices />}
      </div>
    </Page>
  );
}

function CardExpiring() {
  const { can, dates } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  const { data } = useBilling();
  const card = data?.paymentMethod;
  if (!data?.nextInvoice || !card?.expiringSoon) return null;
  const month = dates.month(
    new Date(Date.UTC(card.expYear, card.expMonth - 1, 15)).toISOString(),
  );
  const due = dates.date(data.nextInvoice.dueAt);
  return (
    <Alert
      title={`Your ${card.brand} ending in ${card.last4} expires in ${month}`}
      actions={
        can("billing.manage") && (
          <Button variant="secondary" onClick={todo("Update card")}>
            Update card
          </Button>
        )
      }
    >
      {desktop
        ? `Update it before your next invoice on ${due} so Repyx keeps running without a gap.`
        : `Update it before ${due} so Repyx keeps running.`}
    </Alert>
  );
}

function YourProducts() {
  const desktop = useDesktop();
  const todo = useTodo();
  const query = useProducts();
  return (
    <section
      aria-labelledby="your-products"
      className="flex flex-col gap-3.5 lg:gap-3"
    >
      <div className="flex items-center justify-between">
        <h2 id="your-products" className="text-section-title text-text-primary">
          Your products
        </h2>
        <SectionLink href="/products" chevron={desktop}>
          {desktop ? "Manage products" : "Manage"}
        </SectionLink>
      </div>
      <div className="flex flex-col gap-4 lg:flex-row">
        <Card className="flex-1 rounded-xl">
          <Async
            query={query}
            label="your products"
            loading={<RowsSkeleton rows={4} />}
          >
            {(data) =>
              data.products.map(({ subscription }) => (
                <RepyxCard
                  key={subscription.product}
                  subscription={subscription}
                />
              ))
            }
          </Async>
        </Card>
        {desktop ? (
          <div className="flex w-85 shrink-0 flex-col items-start gap-3 rounded-xl border border-dashed border-border-strong bg-surface-subtle px-5 py-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-black">
              <Logo variant="holding-icon-on-dark" height={22} alt="" />
            </span>
            <h3 className="text-card-title text-text-primary">
              More products, same sign-in
            </h3>
            <p className="text-body-small text-text-secondary">
              When Linnium launches a new product for your business, it will
              appear here and use this account and payment method.
            </p>
            <Button
              size="small"
              variant="secondary"
              className="mt-auto"
              onClick={todo("Get product updates", "needs a design")}
            >
              Get product updates
            </Button>
          </div>
        ) : (
          <Link
            href="/products"
            className="flex items-center gap-3 rounded-lg border border-dashed border-border-strong px-3.5 py-3"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black">
              <Logo variant="holding-icon-on-dark" height={16} alt="" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-body-small font-medium text-text-primary">
                More products, same sign-in
              </span>
              <span className="text-caption text-text-secondary">
                New Linnium products will show up here.
              </span>
            </span>
            <ChevronRight
              aria-hidden
              className="size-5 shrink-0 text-text-secondary"
            />
          </Link>
        )}
      </div>
    </section>
  );
}

function RepyxCard({ subscription }: { subscription: Subscription }) {
  const { dates } = useBusiness();
  const desktop = useDesktop();
  const team = useTeam().data;
  const withAccess = team?.members.filter(({ access }) => access).length;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3.5 bg-repyx-ink px-4 py-3.5 lg:px-5">
        <RepyxMark />
        <div className="min-w-0 flex-1">
          <h3 className="text-card-title text-text-on-dark lg:text-section-title">
            Repyx
          </h3>
          <p className="text-body-small text-text-on-dark-muted">
            Gym and studio management
          </p>
        </div>
        <SubscriptionBadge status={subscription.status} />
      </div>
      <Facts
        size="medium"
        divided={false}
        className="flex-1"
        facts={[
          {
            label: "Plan",
            value: planName(subscription.planId),
            caption:
              subscription.interval === "month"
                ? "Billed monthly"
                : "Billed yearly",
          },
          {
            label: "Locations",
            value: subscription.locationCount,
            caption: planCopy.locationPrice(subscription),
          },
          {
            label: "People with access",
            value: team ? (
              `${withAccess} of ${team.members.length}`
            ) : (
              <Skeleton className="my-1.5 w-15" />
            ),
            caption: planCopy.access,
          },
          {
            label: "Renews",
            value: dates.date(subscription.renewsAt),
            caption: money(subscription.total),
          },
        ]}
      />
      <div className="flex items-center gap-2.5 border-t border-border bg-surface-subtle px-4 py-3 max-lg:*:flex-1 lg:px-5">
        <Button asChild size={desktop ? "small" : "default"}>
          <ExternalLink href={links.repyx}>
            <ArrowUpRight aria-hidden />
            Open Repyx
          </ExternalLink>
        </Button>
        <Button
          asChild
          size={desktop ? "small" : "default"}
          variant={desktop ? "ghost" : "secondary"}
        >
          <Link href="/billing">Manage plan</Link>
        </Button>
        {desktop && (
          <span className="ml-auto font-mono text-mono text-text-tertiary">
            {hostOf(links.repyx)}
          </span>
        )}
      </div>
    </div>
  );
}

function Summary({
  icon: Icon,
  title,
  label,
  value,
  beside,
  children,
  href,
  link,
}: {
  icon: LucideIcon;
  title: string;
  label: string;
  value: ReactNode;
  beside?: ReactNode;
  children: ReactNode;
  href: string;
  link: string;
}) {
  return (
    <div className="flex flex-col border-l border-border px-6 py-4 first:border-l-0">
      <h3 className="flex h-8 items-center gap-2.5 pl-1.5 text-card-title text-text-primary">
        <Icon aria-hidden className="size-5" />
        {title}
      </h3>
      <p className="pt-3.5 text-label text-text-secondary">{label}</p>
      <div className="flex min-h-9 items-center gap-3 pt-1">
        <p className="text-number-large text-text-primary">{value}</p>
        {beside}
      </div>
      <div className="min-h-14 pt-3 text-body-small text-text-secondary">
        {children}
      </div>
      <div className="mt-auto border-t border-border pt-3 pb-0.5">
        <SectionLink href={href}>{link}</SectionLink>
      </div>
    </div>
  );
}

const waiting = <Skeleton className="h-6 w-24" />;

function Summaries() {
  const { can } = useBusiness();
  const desktop = useDesktop();
  const showBilling = can("billing.view");
  if (!desktop) return <AtAGlance />;
  return (
    <Card
      aria-label="At a glance"
      className={cn(
        "grid rounded-xl",
        showBilling ? "grid-cols-3" : "grid-cols-2",
      )}
    >
      {showBilling && <BillingSummary />}
      <TeamSummary />
      <SecuritySummary />
    </Card>
  );
}

function BillingSummary() {
  const { dates } = useBusiness();
  const { data, error } = useBilling();
  const card = data?.paymentMethod;
  return (
    <Summary
      icon={CreditCard}
      title="Billing"
      label="Next invoice"
      value={
        error
          ? "Not available"
          : data
            ? data.nextInvoice
              ? money(data.nextInvoice.amount)
              : money(0)
            : waiting
      }
      href="/billing"
      link="View billing"
    >
      {data?.nextInvoice && (
        <>
          Due {dates.date(data.nextInvoice.dueAt)}
          {card && (
            <>
              {" "}
              &nbsp;·&nbsp; {card.brand} •••• {card.last4}
            </>
          )}
        </>
      )}
    </Summary>
  );
}

function TeamSummary() {
  const { data, error } = useTeam();
  return (
    <Summary
      icon={Users}
      title="Team"
      label="Members"
      value={error ? "Not available" : data ? data.members.length : waiting}
      beside={
        <span className="flex">
          {data?.members.slice(0, 4).map((member) => (
            <Avatar
              key={member.id}
              name={member.name}
              size="small"
              className="-ml-1.5 border-2 border-surface-card first:ml-0"
            />
          ))}
        </span>
      }
      href="/team"
      link="Manage team"
    >
      {!!data?.invites.length && (
        <Badge tone="warning">
          {plural(data.invites.length, "invite")} pending
        </Badge>
      )}
    </Summary>
  );
}

function SecuritySummary() {
  const { dates } = useBusiness();
  const { data, error } = useSecurity();
  const me = data?.me;
  const lastDay = me && dates.relativeDay(me.lastSignIn.at)?.toLowerCase();
  return (
    <Summary
      icon={ShieldCheck}
      title="Security"
      label="2-step verification"
      value={
        error ? "Not available" : me ? (me.twoStep ? "On" : "Off") : waiting
      }
      beside={me?.twoStep && <Badge tone="success">Protected</Badge>}
      href="/security"
      link="Review security"
    >
      {me && (
        <>
          Last sign-in {lastDay ?? dates.date(me.lastSignIn.at)} at{" "}
          {dates.time(me.lastSignIn.at)} &nbsp;·&nbsp; {me.lastSignIn.location}
        </>
      )}
    </Summary>
  );
}

function GlanceRow({
  icon: Icon,
  href,
  title,
  children,
}: {
  icon: LucideIcon;
  href: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="border-t border-border first:border-t-0">
      <Link
        href={href}
        className="flex items-center gap-3 px-3.5 py-3 field-focus"
      >
        <span className="flex size-8 shrink-0 items-center justify-center text-text-secondary">
          <Icon aria-hidden className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-body-small font-medium text-text-primary">
            {title}
          </span>
          <span className="flex min-h-5 flex-wrap items-center gap-2 text-caption text-text-secondary">
            {children}
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className="size-5 shrink-0 text-text-secondary"
        />
      </Link>
    </li>
  );
}

function AtAGlance() {
  const { can, dates } = useBusiness();
  const billing = useBilling();
  const team = useTeam();
  const security = useSecurity();
  const pending = (failed: boolean) =>
    failed ? "Not available" : <Skeleton className="w-30" />;
  const next = billing.data?.nextInvoice;
  const coverage = security.data?.twoStepCoverage;
  return (
    <Section title="At a glance">
      <ul>
        {can("billing.view") && (
          <GlanceRow icon={CreditCard} href="/billing" title="Billing">
            {billing.data
              ? next
                ? `${money(next.amount)} due ${dates.date(next.dueAt)}`
                : money(0)
              : pending(billing.isError)}
          </GlanceRow>
        )}
        <GlanceRow icon={Users} href="/team" title="Team">
          {team.data ? (
            <>
              {plural(team.data.members.length, "member")}
              {team.data.invites.length > 0 && (
                <Badge tone="warning">
                  {plural(team.data.invites.length, "invite")} pending
                </Badge>
              )}
            </>
          ) : (
            pending(team.isError)
          )}
        </GlanceRow>
        <GlanceRow icon={ShieldCheck} href="/security" title="Security">
          {coverage
            ? `Two-step on for ${coverage.on} of ${coverage.total} people`
            : pending(security.isError)}
        </GlanceRow>
      </ul>
    </Section>
  );
}

function RecentActivity() {
  const { dates } = useBusiness();
  const desktop = useDesktop();
  const query = useActivity({ limit: 5 });
  return (
    <Section
      title="Recent activity"
      className="rounded-xl lg:flex-1"
      action={<SectionLink href="/activity">View all</SectionLink>}
      mobileAction={
        <SectionLink href="/activity" chevron={false}>
          View all
        </SectionLink>
      }
    >
      <Async
        query={query}
        label="recent activity"
        loading={<RowsSkeleton rows={5} avatar />}
      >
        {({ pages }) => {
          const events = pages[0]?.events ?? [];
          if (events.length === 0) {
            return (
              <p className="px-5 py-8 text-center text-body-small text-text-secondary">
                {/* TODO(copy): no empty state is designed for this card. */}
                Changes to billing, people and security show up here.
              </p>
            );
          }
          return (
            <ul>
              {events.slice(0, desktop ? 5 : 4).map((event) => (
                <li
                  key={event.id}
                  className="flex gap-3 border-t border-border px-3.5 py-3 first:border-t-0 lg:items-center lg:px-5 lg:py-2.5"
                >
                  <ActorMark
                    actor={event.actor}
                    size={desktop ? "medium" : "small"}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1 lg:flex-row lg:items-center lg:gap-3">
                    <p className="min-w-0 flex-1 text-body-small text-text-secondary lg:text-body">
                      <strong className="font-medium text-text-primary">
                        {event.actor.name}
                      </strong>{" "}
                      <ActivityText text={event.text} />
                    </p>
                    <div className="flex items-center gap-2 text-caption text-text-secondary max-lg:flex-row-reverse max-lg:self-start">
                      <Badge>{areaNames[event.area]}</Badge>
                      <time
                        dateTime={event.at}
                        className="whitespace-nowrap lg:w-28 lg:text-right"
                      >
                        {dates.when(event.at)}
                      </time>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          );
        }}
      </Async>
    </Section>
  );
}

function RecentInvoices() {
  const { dates } = useBusiness();
  const query = useInvoices({ limit: 3 });
  return (
    <Section
      title="Recent invoices"
      className="w-85 shrink-0 rounded-xl"
      action={<SectionLink href="/billing#invoices">All invoices</SectionLink>}
    >
      <Async query={query} label="invoices" loading={<RowsSkeleton rows={3} />}>
        {({ invoices }) =>
          invoices.length === 0 ? (
            <p className="px-5 py-8 text-center text-body-small text-text-secondary">
              No invoices yet
            </p>
          ) : (
            <ul>
              {invoices.map((invoice) => (
                <li
                  key={invoice.id}
                  className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 first:border-t-0"
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-mono text-text-primary">
                      {invoice.number}
                    </span>
                    <span className="text-caption text-text-secondary">
                      {dates.date(invoice.issuedAt)} &nbsp;·&nbsp; Repyx
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-body font-medium text-text-primary">
                      {money(invoice.amount)}
                    </span>
                    <InvoiceBadge status={invoice.status} />
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </Async>
    </Section>
  );
}
