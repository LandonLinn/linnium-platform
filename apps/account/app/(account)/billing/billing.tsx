"use client";

import {
  allInvoicesPdfUrl,
  invoiceFilters,
  invoicePdfUrl,
  undoCancellation,
  type PaymentCard,
  type Subscription,
} from "@linnium/api-client/account";
import {
  Alert,
  Badge,
  Button,
  Card,
  ChipGroup,
  cn,
  EmptyState,
  IconButton,
  KeyValueList,
  KeyValueRow,
  RepyxMark,
  Skeleton,
  Table,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TextButton,
} from "@linnium/ui";
import { Check, CreditCard, Download, LockKeyhole, Plus } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { mailTo } from "@/components/contacts";
import { useOpenDialog } from "@/components/dialogs/provider";
import { LockedButton } from "@/components/locked-button";
import { Page } from "@/components/page";
import { PaymentFailedAlert, WhatHappensNext } from "@/components/past-due";
import {
  Async,
  Facts,
  FactsSkeleton,
  RowsSkeleton,
  Section,
  SectionLink,
} from "@/components/section";
import { InvoiceBadge, SubscriptionBadge } from "@/components/status";
import { endSentence, money, plural } from "@/lib/format";
import { pastDueDates } from "@/lib/past-due";
import { planCopy, planName } from "@/lib/plan-copy";
import {
  keys,
  useBilling,
  useContacts,
  useDetails,
  useInvoices,
} from "@/lib/queries";
import { useSaveFailed } from "@/lib/save-failed";
import { addressLine } from "@/lib/us";
import { useDesktop } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";

const expiry = ({ expMonth, expYear }: PaymentCard) =>
  `${String(expMonth).padStart(2, "0")}/${String(expYear % 100).padStart(2, "0")}`;

const per = ({ interval }: Subscription) =>
  interval === "month" ? "per month" : "per year";

export function Billing() {
  const { business, can } = useBusiness();
  const desktop = useDesktop();
  const pastDue = useBilling().data?.pastDue;
  const details = useDetails().data;
  const invoices = useInvoices({ limit: 5 }).data;
  const payer = details?.billing.legalName ?? business.name;
  return (
    <Page
      title="Billing"
      description={`Plans, payment and invoices for every Linnium product, billed to ${endSentence(payer)}`}
      actions={
        desktop &&
        !!invoices?.total && (
          <Button asChild variant="secondary">
            <a href={allInvoicesPdfUrl(business.id)} download>
              <Download aria-hidden />
              Download invoices
            </a>
          </Button>
        )
      }
      note="Every charge, refund and plan change is also listed in Activity, with who made it."
    >
      {!can("billing.manage") && <ViewOnly />}
      <PaymentFailedAlert />
      {pastDue && <WhatHappensNext pastDue={pastDue} />}
      <SummaryCard />
      <Subscriptions />
      <div className="flex flex-col gap-4 lg:flex-row">
        <PaymentMethod />
        <BillingDetails />
      </div>
      <Invoices />
    </Page>
  );
}

const listOr = new Intl.ListFormat("en-US", { type: "disjunction" });
const listAnd = new Intl.ListFormat("en-US");

/** Who can change billing, and a short reason for locked buttons. */
function useBillingManagers() {
  const people = useContacts().data?.contacts.filter(({ permissions }) =>
    permissions.includes("billing.manage"),
  );
  const roles = [...new Set(people?.map(({ roleName }) => roleName))].map(
    (name) => (name === "Owner" ? "owner" : `${name} role`),
  );
  const who = roles.length ? listOr.format(roles) : "owner";
  return { people, reason: `Only the ${who} can change this` };
}

/** Figma 46:3779 */
function ViewOnly() {
  const { business } = useBusiness();
  const { people } = useBillingManagers();
  if (!people?.length) return null;
  const owner = people.find(({ roleName }) => roleName === "Owner");
  const names = people.map(({ name, roleName }) => `${name} (${roleName})`);
  return (
    <Alert
      tone="info"
      icon={LockKeyhole}
      title="You can view billing, but not change it"
      actions={
        owner && (
          <Button asChild variant="secondary">
            <a href={mailTo([owner], `Billing for ${business.name}`)}>
              Ask {owner.name.split(" ")[0]}
            </a>
          </Button>
        )
      }
    >
      Only {listAnd.format(names)} can change plans, cancel or update the
      payment method.
    </Alert>
  );
}

function SummaryCard() {
  const { dates } = useBusiness();
  const desktop = useDesktop();
  const query = useBilling();
  const labels = desktop
    ? ["Next invoice", "Monthly total", "Balance due", "Payment method"]
    : ["Next invoice", "Balance due", "Monthly total", "Payment method"];
  return (
    <Card aria-label="Summary" className="lg:rounded-xl">
      <Async
        query={query}
        label="billing summary"
        loading={<FactsSkeleton labels={labels} />}
      >
        {(data) => {
          const card = data.paymentMethod;
          const trial = data.subscriptions.some(
            ({ status }) => status === "trialing",
          );
          const next = {
            label: "Next invoice",
            value: data.nextInvoice ? money(data.nextInvoice.amount) : "None",
            caption: data.nextInvoice && dates.date(data.nextInvoice.dueAt),
          };
          const total = {
            label: "Monthly total",
            value: money(data.monthlyTotal),
            caption:
              trial && data.nextInvoice
                ? `Starts ${dates.date(data.nextInvoice.dueAt)}`
                : plural(data.subscriptions.length, "product"),
          };
          const balance = {
            label: "Balance due",
            value: money(data.balanceDue),
            tone: data.pastDue ? ("error" as const) : undefined,
            caption:
              desktop &&
              (data.pastDue
                ? `Due since ${dates.shortDate(data.pastDue.declinedAt)}`
                : data.balanceDue === 0 && "Nothing owed"),
            badge:
              data.balanceDue === 0 ? (
                <Badge tone="success">Paid up</Badge>
              ) : (
                <Badge tone="error">Past due</Badge>
              ),
          };
          const method = {
            label: "Payment method",
            value: card ? `${card.brand} •••• ${card.last4}` : "Not added",
            small: true,
            caption: desktop && card && `Expires ${expiry(card)}`,
            badge: data.pastDue ? (
              <Badge tone="error">Declined</Badge>
            ) : (
              card?.expiringSoon && <Badge tone="warning">Expiring soon</Badge>
            ),
          };
          return (
            <Facts
              facts={
                desktop
                  ? [next, total, balance, method]
                  : [next, balance, total, method]
              }
            />
          );
        }}
      </Async>
    </Card>
  );
}

function Subscriptions() {
  const desktop = useDesktop();
  const query = useBilling();
  return (
    <Section
      title="Subscriptions"
      action={<SectionLink href="/products">Browse products</SectionLink>}
      mobileAction={
        <SectionLink href="/products" chevron={false}>
          Browse
        </SectionLink>
      }
    >
      <Async
        query={query}
        label="subscriptions"
        loading={<RowsSkeleton rows={3} />}
      >
        {({ subscriptions }) =>
          subscriptions.map((item) =>
            desktop ? (
              <SubscriptionRow key={item.product} subscription={item} />
            ) : (
              <SubscriptionCard key={item.product} subscription={item} />
            ),
          )
        }
      </Async>
    </Section>
  );
}

function SubscriptionActions({ subscription }: { subscription: Subscription }) {
  const { can } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const saveFailed = useSaveFailed();
  const { reason } = useBillingManagers();
  const keep = useSave({
    save: (id) => undoCancellation(id, subscription.product),
    into: keys.billing,
  });
  const keepRepyx = () =>
    keep.mutate(undefined, {
      onError: () => saveFailed("the change", keepRepyx),
    });
  if (subscription.status === "canceled") return null;
  const size = desktop ? "small" : "default";
  const cancel = (
    <>
      Cancel<span className="sr-only"> Repyx</span>
    </>
  );
  if (!can("billing.manage")) {
    return (
      <>
        <LockedButton
          size={size}
          variant="secondary"
          className="max-lg:flex-1"
          reason={reason}
        >
          Change plan
        </LockedButton>
        <LockedButton size={size} variant="ghost" reason={reason}>
          {cancel}
        </LockedButton>
      </>
    );
  }
  if (subscription.endsAt) {
    // TODO(copy): Figma has no version for a canceled plan that still runs.
    return (
      <Button
        size={size}
        variant="secondary"
        className="max-lg:flex-1"
        disabled={keep.isPending}
        onClick={keepRepyx}
      >
        Keep Repyx
      </Button>
    );
  }
  return (
    <>
      <Button
        size={size}
        variant="secondary"
        className="max-lg:flex-1"
        onClick={() => openDialog({ name: "change-plan" })}
      >
        Change plan
      </Button>
      <Button
        size={size}
        variant="ghost"
        onClick={() => openDialog({ name: "cancel-plan" })}
      >
        {cancel}
      </Button>
    </>
  );
}

const addOnNames = ({ addOns }: Subscription) =>
  addOns.length ? addOns.map(({ name }) => name).join(", ") : "None yet";

/** The date that matters next: a retry, the end, or the renewal. */
function useNextDate(subscription: Subscription) {
  const { me, dates } = useBusiness();
  const pastDue = useBilling().data?.pastDue;
  const retry = pastDue && pastDueDates(pastDue, me.now).nextRetry;
  if (retry) return { label: "Next try", date: dates.date(retry) };
  if (subscription.endsAt) {
    return { label: "Ends", date: dates.date(subscription.endsAt) };
  }
  return { label: "Renews", date: dates.date(subscription.renewsAt) };
}

function SubscriptionRow({ subscription }: { subscription: Subscription }) {
  const next = useNextDate(subscription);
  const plan = planName(subscription.planId);
  return (
    <div>
      <div className="flex items-center gap-4 px-5 py-4">
        <RepyxMark />
        <div className="min-w-0 flex-1">
          <h3 className="text-card-title text-text-primary">Repyx</h3>
          <p className="text-body-small text-text-secondary">
            {plan} plan &nbsp;·&nbsp;{" "}
            {subscription.interval === "month"
              ? "Billed monthly"
              : "Billed yearly"}{" "}
            &nbsp;·&nbsp; {planCopy.subscriptionLocations(subscription)}
          </p>
        </div>
        <div className="w-28 text-right">
          <p className="text-card-title text-text-primary">
            {money(subscription.total)}
          </p>
          <p className="text-caption text-text-secondary">
            {per(subscription)}
          </p>
        </div>
        <div className="w-25 pl-5">
          <p className="text-caption text-text-secondary">{next.label}</p>
          <p className="text-body-small text-text-primary">{next.date}</p>
        </div>
        <SubscriptionBadge
          status={subscription.status}
          ending={!!subscription.endsAt}
        />
        <SubscriptionActions subscription={subscription} />
      </div>
      <dl className="pr-5 pb-2.5 pl-19 text-body-small">
        <div className="flex items-center gap-3 border-t border-border py-2.5">
          <dt className="w-40 font-medium text-text-primary">{plan} plan</dt>
          <dd className="flex-1 text-text-secondary">
            {planCopy.lineItem(subscription)}
          </dd>
          <dd className="text-text-primary">{money(subscription.total)}</dd>
        </div>
        <div className="flex items-center gap-3 border-t border-border py-2.5">
          <dt className="w-40 font-medium text-text-primary">Add-ons</dt>
          <dd className="flex-1 text-text-secondary">
            {addOnNames(subscription)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function SubscriptionCard({ subscription }: { subscription: Subscription }) {
  const next = useNextDate(subscription);
  const rows: [string, ReactNode][] = [
    [
      "Price",
      <span key="price">
        <span className="font-medium">{money(subscription.total)}</span>{" "}
        <span className="text-text-secondary">/ {subscription.interval}</span>
      </span>,
    ],
    [next.label, next.date],
    ["Locations", planCopy.lineItem(subscription)],
  ];
  return (
    <div>
      <div className="flex items-center gap-3 border-b border-border px-3.5 py-3">
        <RepyxMark />
        <div className="min-w-0 flex-1">
          <h3 className="text-card-title text-text-primary">Repyx</h3>
          <p className="text-caption text-text-secondary">
            {planName(subscription.planId)} plan &nbsp;·&nbsp;{" "}
            {subscription.interval === "month"
              ? "Billed monthly"
              : "Billed yearly"}
          </p>
        </div>
        <SubscriptionBadge
          status={subscription.status}
          ending={!!subscription.endsAt}
        />
      </div>
      <dl className="divide-y divide-border text-body-small">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-text-secondary">{label}</dt>
            <dd className="text-right text-text-primary">{value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-text-secondary">Add-ons</dt>
          <dd className="text-text-primary">{addOnNames(subscription)}</dd>
        </div>
      </dl>
      <div className="flex gap-2 border-t border-border bg-surface-subtle px-3.5 py-3">
        <SubscriptionActions subscription={subscription} />
      </div>
    </div>
  );
}

function PaymentMethod() {
  const { can, dates } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const { reason } = useBillingManagers();
  const query = useBilling();
  const manage = can("billing.manage");
  const updateCard = () => openDialog({ name: "card", use: "default" });
  const openBackup = () => openDialog({ name: "card", use: "backup" });
  const backupLabel = (
    <>
      <Plus aria-hidden />
      {desktop ? "Add backup card" : "Add backup"}
    </>
  );
  const canAddBackup =
    query.data?.paymentMethod && !query.data.backupPaymentMethod;
  const addBackup =
    canAddBackup &&
    (manage ? (
      <Button size="small" variant="secondary" onClick={openBackup}>
        {backupLabel}
      </Button>
    ) : (
      <LockedButton size="small" variant="secondary" reason={reason}>
        {backupLabel}
      </LockedButton>
    ));
  return (
    <Section
      title="Payment method"
      className="lg:flex-1"
      action={addBackup}
      mobileAction={null}
      footer={
        <p className="flex items-center gap-2">
          <Check aria-hidden className="size-5 shrink-0" />
          {desktop
            ? "Card details are stored by our payment processor. Linnium never sees your full card number."
            : "Your payment processor stores the card. Linnium never sees the full number."}
        </p>
      }
    >
      <Async
        query={query}
        label="payment method"
        loading={<RowsSkeleton rows={1} />}
      >
        {({
          paymentMethod: card,
          backupPaymentMethod: backup,
          nextInvoice,
          pastDue,
        }) => {
          if (!card) {
            return (
              // TODO(copy): no "no card yet" text is designed.
              <EmptyState
                icon={CreditCard}
                title="No card yet"
                className="py-6"
                actions={
                  manage && (
                    <Button
                      size="small"
                      onClick={() =>
                        openDialog({
                          name: "card",
                          use: "default",
                          isFirst: true,
                        })
                      }
                    >
                      Add card
                    </Button>
                  )
                }
              >
                Add a card before your first invoice.
              </EmptyState>
            );
          }
          const badge = pastDue ? (
            <Badge tone="error">
              Declined {dates.shortDate(pastDue.declinedAt)}
            </Badge>
          ) : (
            card.expiringSoon && <Badge tone="warning">Expiring soon</Badge>
          );
          const updateProps = {
            size: desktop ? ("small" as const) : ("default" as const),
            className: "max-lg:flex-1",
            children: "Update card",
          };
          return (
            <>
              <CardRow card={card} use="Default for all products">
                {desktop && badge}
                {desktop &&
                  (manage ? (
                    <Button {...updateProps} onClick={updateCard} />
                  ) : (
                    <LockedButton {...updateProps} reason={reason} />
                  ))}
              </CardRow>
              {!desktop && badge && (
                <p className="flex flex-wrap items-center gap-2 px-3.5 pb-3 text-caption text-text-secondary">
                  {badge}
                  {pastDue
                    ? "Bank declined the charge"
                    : nextInvoice &&
                      `Update before ${dates.shortDate(nextInvoice.dueAt)}`}
                </p>
              )}
              {!desktop && manage && (
                <div className="flex gap-2 px-3.5 pb-3.5">
                  <Button {...updateProps} onClick={updateCard} />
                  {canAddBackup && (
                    <Button
                      variant="secondary"
                      className="flex-1"
                      onClick={openBackup}
                    >
                      {backupLabel}
                    </Button>
                  )}
                </div>
              )}
              {backup && (
                <div className="border-t border-border">
                  {/* TODO(copy): a saved backup card is not drawn. */}
                  <CardRow card={backup} use="Backup">
                    {manage && (
                      <Button
                        size="small"
                        variant="secondary"
                        onClick={openBackup}
                      >
                        Replace
                      </Button>
                    )}
                  </CardRow>
                </div>
              )}
            </>
          );
        }}
      </Async>
    </Section>
  );
}

function CardRow({
  card,
  use,
  children,
}: {
  card: PaymentCard;
  use: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 px-3.5 py-3.5 max-lg:gap-3 lg:px-5 lg:py-5">
      <span
        aria-hidden
        className="flex h-8 min-w-12 shrink-0 items-center justify-center rounded-sm border border-border px-1.5 text-caption font-semibold text-navy"
      >
        {card.brand}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-body font-medium text-text-primary">
          {card.brand} ending in {card.last4}
        </p>
        <p className="text-body-small text-text-secondary">
          Expires {expiry(card)} &nbsp;·&nbsp; {use}
        </p>
      </div>
      {children}
    </div>
  );
}

function BillingDetails() {
  const { can } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const query = useDetails();
  const canEdit = can("billing.manage") || can("business.manage");
  const edit = canEdit && (
    <TextButton onClick={() => openDialog({ name: "billing-details" })}>
      Edit<span className="sr-only"> billing details</span>
    </TextButton>
  );
  return (
    <Section
      title="Billing details"
      className="lg:w-105 lg:shrink-0"
      action={edit}
    >
      <Async
        query={query}
        label="billing details"
        loading={<RowsSkeleton rows={4} />}
      >
        {({ billing }) => (
          <KeyValueList className="lg:[--label-width:--spacing(30)]">
            <KeyValueRow label="Billing contact">
              {billing.contactName} &nbsp;·&nbsp; {billing.contactEmail}
            </KeyValueRow>
            <KeyValueRow label="Legal name">{billing.legalName}</KeyValueRow>
            <KeyValueRow label="Address">{addressLine(billing)}</KeyValueRow>
            <KeyValueRow
              label="Tax ID"
              action={
                !desktop &&
                !billing.taxId &&
                canEdit && (
                  <TextButton
                    onClick={() =>
                      openDialog({ name: "billing-details", focus: "taxId" })
                    }
                  >
                    Add<span className="sr-only"> tax ID</span>
                  </TextButton>
                )
              }
            >
              {billing.taxId ?? (
                <span className="text-text-secondary">Not added</span>
              )}
            </KeyValueRow>
          </KeyValueList>
        )}
      </Async>
    </Section>
  );
}

const invoiceHref = (id: string) =>
  `/billing/invoices/${encodeURIComponent(id)}`;

const pageSize = 5;
type Filter = "all" | (typeof invoiceFilters)[number];
const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "due", label: "Due" },
  { value: "refunded", label: "Refunded" },
];

function Invoices() {
  const { business, can, dates } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(0);
  // Mobile adds to the list, desktop turns pages.
  const [shown, setShown] = useState(pageSize);
  const status = filter === "all" ? undefined : filter;
  const query = useInvoices(
    desktop
      ? { status, offset: page * pageSize, limit: pageSize }
      : { status, limit: shown },
  );
  const billing = useBilling().data;
  const details = useDetails().data;
  const data = query.data;
  const none = data?.total === 0 && filter === "all";

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(0);
    setShown(pageSize);
  }

  const chips = !none && !query.isError && (
    <fieldset disabled={!data} className="contents">
      <legend className="sr-only">Filter</legend>
      <ChipGroup
        label="Filter invoices"
        value={filter}
        onValueChange={changeFilter}
        options={filters}
        className={cn(!data && "opacity-45")}
      />
    </fieldset>
  );

  const downloadAll = !!data?.total && (
    <TextButton asChild>
      <a href={allInvoicesPdfUrl(business.id)} download>
        Download all
      </a>
    </TextButton>
  );

  return (
    <Section
      id="invoices"
      title="Invoices"
      mobileAction={downloadAll}
      header={(titleId) => (
        <div className="flex min-h-14 items-center gap-3 border-b border-border px-5 py-3">
          <h2 id={titleId} className="flex-1 text-card-title text-text-primary">
            Invoices
          </h2>
          {chips}
        </div>
      )}
      bare
    >
      {!desktop && chips}
      <InvoiceFrame desktop={desktop}>
        <Async
          query={query}
          label="invoices"
          errorTitle="We couldn’t load your invoices"
          errorBody="This is on our side, and your billing isn’t affected. Charges and receipts still go out as normal. Try again in a moment."
          loading={
            desktop ? (
              <InvoiceTable>
                {Array.from({ length: pageSize }, (_, index) => (
                  <TableRow key={index}>
                    {Array.from({ length: 7 }, (_, cell) => (
                      <TableCell key={cell}>
                        {cell < 6 && <Skeleton className="my-1.5 w-20" />}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </InvoiceTable>
            ) : (
              <RowsSkeleton rows={5} />
            )
          }
        >
          {({ invoices, total }) => {
            if (total === 0) {
              const next = billing?.nextInvoice;
              return filter === "all" ? (
                <EmptyState
                  title="No invoices yet"
                  actions={
                    can("billing.manage") && (
                      <Button
                        size="small"
                        onClick={() => openDialog({ name: "billing-details" })}
                      >
                        Update billing details
                      </Button>
                    )
                  }
                >
                  {next && details
                    ? `Your first invoice for Repyx is issued on ${dates.date(next.dueAt)}. We’ll email ${details.billing.invoiceEmail} a receipt the moment it’s paid.`
                    : null}
                </EmptyState>
              ) : (
                <p className="px-5 py-10 text-center text-body-small text-text-secondary">
                  {/* TODO(copy): no text is designed for an empty filter. */}
                  No {filter} invoices.
                </p>
              );
            }
            const first = page * pageSize;
            return (
              <div
                aria-busy={query.isPlaceholderData}
                className={cn(query.isPlaceholderData && "opacity-45")}
              >
                {desktop ? (
                  <InvoiceTable>
                    {invoices.map((invoice) => (
                      <TableRow
                        key={invoice.id}
                        clickable
                        className={cn(
                          invoice.status === "past-due" &&
                            "bg-error-bg hover:bg-error-bg",
                        )}
                      >
                        <TableCell className="font-mono text-mono">
                          <Link
                            href={invoiceHref(invoice.id)}
                            className="row-target"
                          >
                            {invoice.number}
                          </Link>
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          {dates.date(invoice.issuedAt)}
                        </TableCell>
                        <TableCell>
                          <span className="flex items-center gap-2">
                            <RepyxMark size={20} />
                            Repyx
                          </span>
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          {invoice.description}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {money(invoice.amount)}
                        </TableCell>
                        <TableCell className="pl-6">
                          <InvoiceBadge status={invoice.status} />
                        </TableCell>
                        <TableCell className="py-1.5 text-right">
                          <IconButton
                            asChild
                            label={`Download ${invoice.number}`}
                          >
                            <a
                              href={invoicePdfUrl(business.id, invoice.id)}
                              download
                            >
                              <Download aria-hidden />
                            </a>
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </InvoiceTable>
                ) : (
                  <ul>
                    {invoices.map((invoice) => (
                      <li
                        key={invoice.id}
                        className={cn(
                          "relative flex items-center gap-3 border-t border-border px-3.5 py-3 first:border-t-0",
                          invoice.status === "past-due" && "bg-error-bg",
                        )}
                      >
                        <RepyxMark size={20} />
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <Link
                            href={invoiceHref(invoice.id)}
                            className="font-mono text-mono text-text-primary outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus"
                          >
                            {invoice.number}
                          </Link>
                          <span className="text-caption text-text-secondary">
                            {dates.date(invoice.issuedAt)} &nbsp;·&nbsp;{" "}
                            {invoice.description}
                          </span>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-body-small font-medium text-text-primary">
                            {money(invoice.amount)}
                          </span>
                          <InvoiceBadge status={invoice.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex items-center gap-2 border-t border-border px-3.5 py-2.5 lg:px-5 lg:py-3">
                  <p
                    role="status"
                    className="flex-1 text-caption text-text-secondary lg:text-body-small"
                  >
                    {desktop
                      ? `Showing ${total > pageSize && page > 0 ? `${first + 1} to ${first + invoices.length}` : invoices.length} of ${plural(total, "invoice")}`
                      : `${invoices.length} of ${plural(total, "invoice")}`}
                  </p>
                  {desktop ? (
                    <>
                      <Button
                        size="small"
                        variant="secondary"
                        disabled={page === 0}
                        onClick={() => setPage(page - 1)}
                      >
                        Previous
                      </Button>
                      <Button
                        size="small"
                        variant="secondary"
                        disabled={first + pageSize >= total}
                        onClick={() => setPage(page + 1)}
                      >
                        Next
                      </Button>
                    </>
                  ) : (
                    invoices.length < total && (
                      <Button
                        variant="secondary"
                        className="px-3 text-button-small"
                        onClick={() => setShown(shown + pageSize)}
                      >
                        Load more
                      </Button>
                    )
                  )}
                </div>
              </div>
            );
          }}
        </Async>
      </InvoiceFrame>
    </Section>
  );
}

/** On mobile the chips sit above the card, so the card starts here. */
function InvoiceFrame({
  desktop,
  children,
}: {
  desktop: boolean;
  children: ReactNode;
}) {
  return desktop ? children : <Card aria-label="Invoice list">{children}</Card>;
}

function InvoiceTable({ children }: { children: ReactNode }) {
  return (
    <Table>
      <TableHeader>
        <tr>
          <TableHead className="w-42.5">Invoice</TableHead>
          <TableHead className="w-37.5">Date</TableHead>
          <TableHead className="w-42.5">Product</TableHead>
          <TableHead>Description</TableHead>
          <TableHead className="w-27.5 text-right">Amount</TableHead>
          <TableHead className="w-32 pl-6">Status</TableHead>
          <TableHead className="w-15">
            <span className="sr-only">Download</span>
          </TableHead>
        </tr>
      </TableHeader>
      <tbody>{children}</tbody>
    </Table>
  );
}
