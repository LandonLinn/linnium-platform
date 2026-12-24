"use client";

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
import { ContactList, SendRequest, useManagers } from "@/components/contacts";
import { useOpenDialog } from "@/components/dialogs/provider";
import { ExternalLink } from "@/components/external";
import { Page } from "@/components/page";
import { PaymentFailedAlert } from "@/components/past-due";
import { useRepyxFacts, type Product } from "@/components/repyx-facts";
import { Welcome } from "@/components/welcome";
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
import { pastDueDates } from "@/lib/past-due";
import {
  useActivity,
  useBilling,
  useInvoices,
  useProducts,
  useSecurity,
  useTeam,
} from "@/lib/queries";
import { useDesktop } from "@/lib/use-desktop";

/** Someone who only opens products (Figma 45:3625). */
function useIsMemberView() {
  const { canSee } = useBusiness();
  return !canSee("/billing") && !canSee("/team");
}

/** `welcome` is set right after someone accepts an invite. */
export function Overview({ welcome }: { welcome: boolean }) {
  const { business, can } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const memberView = useIsMemberView();
  return (
    <Page
      title={business.name}
      description={
        memberView
          ? `Your Linnium sign-in and the products ${business.name} gives you access to.`
          : "Billing, people and security for every Linnium product you use."
      }
      showStatus
      actions={
        desktop && (
          <>
            {can("team.invite") && (
              <Button
                variant="secondary"
                onClick={() => openDialog({ name: "invite" })}
              >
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
      {welcome && <Welcome />}
      {can("billing.view") && (
        <>
          <PaymentFailedAlert />
          <CardExpiring />
        </>
      )}
      <YourProducts />
      {memberView ? (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <YourSignIn />
            <NeedSomethingChanged />
          </div>
          <RecentActivity />
        </>
      ) : (
        <>
          <Summaries />
          <div className="flex flex-col gap-4 lg:flex-row">
            <RecentActivity />
            {desktop && can("billing.view") && <RecentInvoices />}
          </div>
        </>
      )}
    </Page>
  );
}

function CardExpiring() {
  const { can, dates } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const { data } = useBilling();
  const card = data?.paymentMethod;
  // A declined payment has its own banner with the same button.
  if (!data?.nextInvoice || !card?.expiringSoon || data.pastDue) return null;
  const month = dates.month(
    new Date(Date.UTC(card.expYear, card.expMonth - 1, 15)).toISOString(),
  );
  const due = dates.date(data.nextInvoice.dueAt);
  return (
    <Alert
      title={`Your ${card.brand} ending in ${card.last4} expires in ${month}`}
      actions={
        can("billing.manage") && (
          <Button
            variant="secondary"
            onClick={() => openDialog({ name: "card", use: "default" })}
          >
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
  const { business } = useBusiness();
  const memberView = useIsMemberView();
  const desktop = useDesktop();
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
        {!memberView && (
          <SectionLink href="/products" chevron={desktop}>
            {desktop ? "Manage products" : "Manage"}
          </SectionLink>
        )}
      </div>
      <div className="flex flex-col gap-4 lg:flex-row">
        <Card className="flex-1 rounded-xl">
          <Async
            query={query}
            label="your products"
            loading={<RowsSkeleton rows={4} />}
          >
            {(data) =>
              data.products.map((product) => (
                <RepyxCard key={product.product} product={product} />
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
              {memberView
                ? `When ${business.name} adds another Linnium product and gives you access, it shows up here with the same sign-in.`
                : "When Linnium launches a new product for your business, it will appear here and use this account and payment method."}
            </p>
            {memberView && (
              <Button
                asChild
                size="small"
                variant="secondary"
                className="mt-auto"
              >
                <Link href="/products#more">Get product updates</Link>
              </Button>
            )}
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

function RepyxCard({ product }: { product: Product }) {
  const { canSee } = useBusiness();
  const desktop = useDesktop();
  const { plan, locations, access, renews } = useRepyxFacts(product);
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
        <SubscriptionBadge
          status={product.status}
          ending={!!product.subscription?.endsAt}
        />
      </div>
      <Facts
        size="medium"
        divided={false}
        className="flex-1"
        facts={[plan, locations, access, renews]}
      />
      <div className="flex items-center gap-2.5 border-t border-border bg-surface-subtle px-4 py-3 max-lg:*:flex-1 lg:px-5">
        <Button asChild size={desktop ? "small" : "default"}>
          <ExternalLink href={links.repyx}>
            <ArrowUpRight aria-hidden />
            Open Repyx
          </ExternalLink>
        </Button>
        {canSee("/billing") && (
          <Button
            asChild
            size={desktop ? "small" : "default"}
            variant={desktop ? "ghost" : "secondary"}
          >
            <Link href="/billing">Manage plan</Link>
          </Button>
        )}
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
  const { canSee } = useBusiness();
  const desktop = useDesktop();
  const showBilling = canSee("/billing");
  const showTeam = canSee("/team");
  if (!desktop) return <AtAGlance />;
  return (
    <Card
      aria-label="At a glance"
      className={cn(
        "grid rounded-xl",
        showBilling && showTeam ? "grid-cols-3" : "grid-cols-2",
      )}
    >
      {showBilling && <BillingSummary />}
      {showTeam && <TeamSummary />}
      <SecuritySummary />
    </Card>
  );
}

function BillingSummary() {
  const { me, dates } = useBusiness();
  const { data, error } = useBilling();
  const card = data?.paymentMethod;
  const pastDue = data?.pastDue;
  if (pastDue) {
    const { nextRetry } = pastDueDates(pastDue, me.now);
    return (
      <Summary
        icon={CreditCard}
        title="Billing"
        label="Balance due"
        value={<span className="text-error">{money(pastDue.amount)}</span>}
        beside={<Badge tone="error">Past due</Badge>}
        href="/billing"
        link="Fix payment"
      >
        Declined {dates.shortDate(pastDue.declinedAt)}
        {nextRetry && (
          <> &nbsp;·&nbsp; Next retry {dates.shortDate(nextRetry)}</>
        )}
      </Summary>
    );
  }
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
  const { canSee, dates } = useBusiness();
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
        {canSee("/billing") && (
          <GlanceRow icon={CreditCard} href="/billing" title="Billing">
            {billing.data ? (
              billing.data.pastDue ? (
                <Badge tone="error">
                  {money(billing.data.pastDue.amount)} past due
                </Badge>
              ) : next ? (
                `${money(next.amount)} due ${dates.date(next.dueAt)}`
              ) : (
                money(0)
              )
            ) : (
              pending(billing.isError)
            )}
          </GlanceRow>
        )}
        {canSee("/team") && (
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
        )}
        <GlanceRow icon={ShieldCheck} href="/security" title="Security">
          {coverage
            ? `Two-step on for ${coverage.on} of ${coverage.total} people`
            : pending(security.isError)}
        </GlanceRow>
      </ul>
    </Section>
  );
}

function YourSignIn() {
  const { me: person } = useBusiness();
  const query = useSecurity();
  return (
    <Section
      title="Your sign-in"
      action={<SectionLink href="/security">Security</SectionLink>}
    >
      <Async
        query={query}
        label="your sign-in"
        loading={<RowsSkeleton rows={3} />}
      >
        {({ me, sessions }) => {
          const others = [
            ...new Set(
              sessions
                .filter(({ isCurrent }) => !isCurrent)
                .map(({ device }) => device),
            ),
          ];
          const rows: [string, string, ReactNode][] = [
            [
              "Email",
              person.email,
              me.emailVerified && <Badge tone="success">Verified</Badge>,
            ],
            [
              "Two-step verification",
              me.twoStep ? "Authenticator app" : "Not set up yet",
              me.twoStep ? (
                <Badge tone="success">On</Badge>
              ) : (
                <Badge tone="warning">Recommended</Badge>
              ),
            ],
            [
              "Signed in on",
              others.length
                ? new Intl.ListFormat("en-US").format([
                    ...others,
                    "this device",
                  ])
                : "This device",
              null,
            ],
          ];
          return (
            <>
              <dl className="divide-y divide-border">
                {rows.map(([label, value, badge]) => (
                  <div
                    key={label}
                    className="flex items-center gap-3 px-3.5 py-3 lg:px-5"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <dt className="text-body-small font-medium text-text-primary">
                        {label}
                      </dt>
                      <dd className="truncate text-caption text-text-secondary">
                        {value}
                      </dd>
                    </div>
                    {badge}
                  </div>
                ))}
              </dl>
              {!me.twoStep && links.signInSettings && (
                <div className="mt-auto border-t border-border px-3.5 py-3 lg:px-5">
                  <Button asChild size="small">
                    <ExternalLink href={links.signInSettings}>
                      Set up two-step
                    </ExternalLink>
                  </Button>
                </div>
              )}
            </>
          );
        }}
      </Async>
    </Section>
  );
}

function NeedSomethingChanged() {
  return (
    <Section
      title="Need something changed?"
      subtitle="These people manage billing, the team and business settings. Ask them for a different role, another product or a change to the business."
    >
      <ContactList people={useManagers()} />
      <div className="mt-auto border-t border-border px-3.5 py-3 lg:px-5">
        <SendRequest size="small" />
      </div>
    </Section>
  );
}

function RecentActivity() {
  const { me, dates } = useBusiness();
  const memberView = useIsMemberView();
  const desktop = useDesktop();
  const query = useActivity({ limit: 5 });
  return (
    <Section
      title={memberView ? "Your recent activity" : "Recent activity"}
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
                        {memberView && event.actor.email === me.email
                          ? "You"
                          : event.actor.name}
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
                  className="relative flex items-center justify-between gap-3 border-t border-border px-5 py-3 first:border-t-0 hover:bg-surface-hover"
                >
                  <div className="flex flex-col gap-1">
                    <Link
                      href={`/billing/invoices/${encodeURIComponent(invoice.id)}`}
                      className="font-mono text-mono text-text-primary outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus"
                    >
                      {invoice.number}
                    </Link>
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
