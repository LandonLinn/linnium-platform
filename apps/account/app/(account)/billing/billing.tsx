"use client";

import {
  invoiceStatuses,
  type Billing as BillingData,
  type Subscription,
} from "@linnium/api-client/account";
import {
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
import { Check, ChevronRight, CreditCard, Download, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { Page } from "@/components/page";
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
import { planCopy, planName } from "@/lib/plan-copy";
import { useBilling, useDetails, useInvoices } from "@/lib/queries";
import { useTodo } from "@/lib/todo";
import { useDesktop } from "@/lib/use-desktop";

type PaymentCard = NonNullable<BillingData["paymentMethod"]>;

const expiry = ({ expMonth, expYear }: PaymentCard) =>
  `${String(expMonth).padStart(2, "0")}/${String(expYear % 100).padStart(2, "0")}`;

const per = ({ interval }: Subscription) =>
  interval === "month" ? "per month" : "per year";

export function Billing() {
  const { business } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  const details = useDetails().data;
  const invoices = useInvoices({ limit: 5 }).data;
  const payer = details?.billing.legalName ?? business.name;
  return (
    <Page
      title="Billing"
      description={`Plans, payment and invoices for every Linnium product, billed to ${endSentence(payer)}`}
      actions={
        desktop && (
          <Button
            variant="secondary"
            disabled={!invoices?.total}
            onClick={todo("Download invoices")}
          >
            <Download aria-hidden />
            Download invoices
          </Button>
        )
      }
      note="Every charge, refund and plan change is also listed in Activity, with who made it."
    >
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
            value: money(data.nextInvoice?.amount ?? 0),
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
            caption:
              desktop && data.balanceDue === 0 ? "Nothing owed" : undefined,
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
            badge: card?.expiringSoon && (
              <Badge tone="warning">Expiring soon</Badge>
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
  const todo = useTodo();
  if (!can("billing.manage") || subscription.status === "canceled") return null;
  const size = desktop ? "small" : "default";
  return (
    <>
      <Button
        size={size}
        variant="secondary"
        className="max-lg:flex-1"
        onClick={todo("Change plan")}
      >
        Change plan
      </Button>
      <Button size={size} variant="ghost" onClick={todo("Cancel Repyx")}>
        Cancel<span className="sr-only"> Repyx</span>
      </Button>
    </>
  );
}

const addOnNames = ({ addOns }: Subscription) =>
  addOns.length ? addOns.map(({ name }) => name).join(", ") : "None yet";

function SubscriptionRow({ subscription }: { subscription: Subscription }) {
  const { dates } = useBusiness();
  const todo = useTodo();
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
          <p className="text-caption text-text-secondary">Renews</p>
          <p className="text-body-small text-text-primary">
            {dates.date(subscription.renewsAt)}
          </p>
        </div>
        <SubscriptionBadge status={subscription.status} />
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
          <dd>
            <TextButton onClick={todo("Browse add-ons", "needs a design")}>
              Browse add-ons
              <ChevronRight aria-hidden />
            </TextButton>
          </dd>
        </div>
      </dl>
    </div>
  );
}

function SubscriptionCard({ subscription }: { subscription: Subscription }) {
  const { can, dates } = useBusiness();
  const todo = useTodo();
  const rows: [string, ReactNode][] = [
    [
      "Price",
      <span key="price">
        <span className="font-medium">{money(subscription.total)}</span>{" "}
        <span className="text-text-secondary">/ {subscription.interval}</span>
      </span>,
    ],
    ["Renews", dates.date(subscription.renewsAt)],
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
        <SubscriptionBadge status={subscription.status} />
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
          <dd className="flex gap-2 text-text-primary">
            {addOnNames(subscription)}
            <TextButton onClick={todo("Browse add-ons", "needs a design")}>
              Browse
            </TextButton>
          </dd>
        </div>
      </dl>
      {can("billing.manage") && (
        <div className="flex gap-2 border-t border-border bg-surface-subtle px-3.5 py-3">
          <SubscriptionActions subscription={subscription} />
        </div>
      )}
    </div>
  );
}

function PaymentMethod() {
  const { can, dates } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  const query = useBilling();
  const manage = can("billing.manage");
  const addBackup = manage && query.data?.paymentMethod && (
    <Button size="small" variant="secondary" onClick={todo("Add backup card")}>
      <Plus aria-hidden />
      Add backup card
    </Button>
  );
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
        {({ paymentMethod: card, nextInvoice }) => {
          if (!card) {
            return (
              // TODO(copy): no "no card yet" text is designed.
              <EmptyState
                icon={CreditCard}
                title="No card yet"
                className="py-6"
                actions={
                  manage && (
                    <Button size="small" onClick={todo("Add card")}>
                      Add card
                    </Button>
                  )
                }
              >
                Add a card before your first invoice.
              </EmptyState>
            );
          }
          const badge = card.expiringSoon && (
            <Badge tone="warning">Expiring soon</Badge>
          );
          return (
            <>
              <div className="flex items-center gap-4 px-3.5 py-3.5 max-lg:gap-3 lg:px-5 lg:py-5">
                <span
                  aria-hidden
                  className="flex h-8 w-12 shrink-0 items-center justify-center rounded-sm border border-border text-caption font-semibold text-navy"
                >
                  {card.brand}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-body font-medium text-text-primary">
                    {card.brand} ending in {card.last4}
                  </p>
                  <p className="text-body-small text-text-secondary">
                    Expires {expiry(card)} &nbsp;·&nbsp; Default for all
                    products
                  </p>
                </div>
                {desktop && badge}
                {desktop && manage && (
                  <Button size="small" onClick={todo("Update card")}>
                    Update card
                  </Button>
                )}
              </div>
              {!desktop && card.expiringSoon && (
                <p className="flex flex-wrap items-center gap-2 px-3.5 pb-3 text-caption text-text-secondary">
                  {badge}
                  {nextInvoice &&
                    `Update before ${dates.shortDate(nextInvoice.dueAt)}`}
                </p>
              )}
              {!desktop && manage && (
                <div className="flex gap-2 px-3.5 pb-3.5">
                  <Button className="flex-1" onClick={todo("Update card")}>
                    Update card
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={todo("Add backup card")}
                  >
                    <Plus aria-hidden />
                    Add backup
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

function BillingDetails() {
  const { can } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  const query = useDetails();
  const edit = can("billing.manage") && (
    <TextButton onClick={todo("Edit billing details")}>Edit</TextButton>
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
            <KeyValueRow label="Address">{billing.address}</KeyValueRow>
            <KeyValueRow
              label="Tax ID"
              action={
                !desktop &&
                !billing.taxId &&
                can("billing.manage") && (
                  <TextButton onClick={todo("Add tax ID")}>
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

const pageSize = 5;
type Filter = "all" | (typeof invoiceStatuses)[number];
const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "due", label: "Due" },
  { value: "refunded", label: "Refunded" },
];

function Invoices() {
  const { can, dates } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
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
    <TextButton onClick={todo("Download invoices")}>Download all</TextButton>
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
                        onClick={todo("Update billing details")}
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
                      <TableRow key={invoice.id}>
                        <TableCell className="font-mono text-mono">
                          {invoice.number}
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
                            label={`Download ${invoice.number}`}
                            onClick={todo(`Download ${invoice.number}`)}
                          >
                            <Download aria-hidden />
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
                        className="flex items-center gap-3 border-t border-border px-3.5 py-3 first:border-t-0"
                      >
                        <RepyxMark size={20} />
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="font-mono text-mono text-text-primary">
                            {invoice.number}
                          </span>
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
