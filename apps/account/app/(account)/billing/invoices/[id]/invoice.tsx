"use client";

import {
  emailInvoice,
  invoicePdfUrl,
  type InvoiceDetail,
} from "@linnium/api-client/account";
import { ApiError } from "@linnium/api-client/client";
import {
  Button,
  Card,
  cn,
  Logo,
  Note,
  RepyxMark,
  TextButton,
  useToast,
} from "@linnium/ui";
import { Check, ChevronLeft, Download, Mail } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { ExternalLink } from "@/components/external";
import { Page } from "@/components/page";
import { Async, RowsSkeleton, Section } from "@/components/section";
import { InvoiceBadge } from "@/components/status";
import { money } from "@/lib/format";
import { hostOf, links } from "@/lib/links";
import { useInvoice } from "@/lib/queries";
import { useSaveFailed } from "@/lib/save-failed";
import { useSave } from "@/lib/use-save";

/** Figma 52:5882. Stacked on mobile, where it is not drawn. */
export function InvoicePage({ id }: { id: string }) {
  const { business, dates } = useBusiness();
  const query = useInvoice(id);
  const { data } = query;
  const toast = useToast();
  const saveFailed = useSaveFailed();
  const email = useSave({ save: emailInvoice });
  const send = () =>
    email.mutate(id, {
      onError: () => saveFailed("the email", send),
      onSuccess: ({ sentTo }) =>
        // TODO(copy): no toast is drawn for this.
        toast({ title: "Invoice sent", detail: `A copy went to ${sentTo}.` }),
    });
  const missing = query.error instanceof ApiError && query.error.status === 404;
  return (
    <Page
      back={
        <TextButton asChild>
          <Link href="/billing#invoices">
            <ChevronLeft aria-hidden />
            All invoices
          </Link>
        </TextButton>
      }
      title={data ? `Invoice ${data.number}` : "Invoice"}
      description={
        data
          ? `Repyx, ${data.description}. ${
              data.paidAt
                ? `Paid ${dates.date(data.paidAt)}.`
                : `Due ${dates.date(data.dueAt)}.`
            }`
          : "Repyx"
      }
      actions={
        data && (
          <>
            <Button
              variant="secondary"
              disabled={email.isPending}
              onClick={send}
            >
              <Mail aria-hidden />
              Email a copy
            </Button>
            <Button asChild variant="secondary">
              <a href={invoicePdfUrl(business.id, id)} download>
                <Download aria-hidden />
                Download PDF
              </a>
            </Button>
          </>
        )
      }
      note="Invoices can’t be changed after they’re issued. Refunds and credits show as separate entries."
    >
      <Async
        query={query}
        label="the invoice"
        // TODO(copy): Figma has no page for an invoice that does not exist.
        errorTitle={missing ? "We couldn’t find this invoice" : undefined}
        errorBody={
          missing ? "Check the link, or pick it from all invoices." : undefined
        }
        loading={
          <Card>
            <RowsSkeleton rows={6} />
          </Card>
        }
      >
        {(invoice) => (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-5">
            <Document invoice={invoice} />
            <div className="flex flex-col gap-4 lg:w-85 lg:shrink-0">
              <Summary invoice={invoice} />
              <History invoice={invoice} />
              <Card
                aria-label="Help with this invoice"
                className="flex flex-col items-start gap-2 px-4 py-4"
              >
                <h2 className="text-body-small font-medium text-text-primary">
                  Question about this invoice?
                </h2>
                <p className="text-caption text-text-secondary">
                  Support sees this invoice with your message, so you won’t need
                  to explain it.
                </p>
                <Button asChild size="small" variant="secondary">
                  {/* TODO: pass the invoice once the support form takes one. */}
                  <ExternalLink href={links.support}>
                    Contact support
                  </ExternalLink>
                </Button>
              </Card>
            </div>
          </div>
        )}
      </Async>
    </Page>
  );
}

function usePeriod({ period }: InvoiceDetail) {
  const { dates } = useBusiness();
  return period
    ? `${dates.shortDate(period.from)} to ${dates.date(period.to)}`
    : "One time";
}

const cardText = ({ card }: InvoiceDetail) =>
  card ? `${card.brand} •••• ${card.last4}` : "None";

function Party({
  title,
  party,
}: {
  title: string;
  party: InvoiceDetail["from"];
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 text-caption text-text-secondary">
      <h3 className="pb-1 font-medium">{title}</h3>
      <p className="font-medium text-text-primary">{party.name}</p>
      {party.addressLines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p className="break-words">{party.email}</p>
    </div>
  );
}

/** The invoice as it looks on paper. */
function Document({ invoice }: { invoice: InvoiceDetail }) {
  const { dates } = useBusiness();
  const facts: [string, string][] = [
    ["Invoice date", dates.date(invoice.issuedAt)],
    ["Due date", dates.date(invoice.dueAt)],
    ["Billing period", usePeriod(invoice)],
    ["Payment", cardText(invoice)],
  ];
  const totals: [string, string, boolean][] = [
    ["Subtotal", money(invoice.subtotal), false],
    ["Total", money(invoice.total), true],
    [
      "Amount paid",
      invoice.amountPaid ? `−${money(invoice.amountPaid)}` : money(0),
      false,
    ],
    ["Amount due", money(invoice.amountDue), true],
  ];
  const right = "text-right whitespace-nowrap";
  return (
    <Card
      aria-label="Invoice document"
      className="min-w-0 flex-1 bg-surface-subtle lg:p-6"
    >
      <div className="flex flex-col gap-7 bg-surface-card px-4 py-6 lg:min-h-232 lg:gap-10 lg:px-14 lg:py-12 lg:shadow-popover">
        <div className="flex items-start justify-between gap-4">
          <Logo variant="linnium-on-light" height={26} />
          <div className="flex flex-col items-end gap-1">
            <p className="text-caption text-text-secondary">Invoice</p>
            <h2 className="font-mono text-section-title font-normal text-text-primary">
              {invoice.number}
            </h2>
            <InvoiceBadge status={invoice.status} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Party title="From" party={invoice.from} />
          <Party title="Bill to" party={invoice.billTo} />
        </div>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border-strong bg-border-strong lg:grid-cols-4">
          {facts.map(([label, value]) => (
            <div
              key={label}
              className="flex flex-col gap-1 bg-surface-card px-3 py-2.5 text-caption"
            >
              <dt className="text-text-secondary">{label}</dt>
              <dd className="font-medium text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
        <table className="w-full text-caption text-text-primary">
          <thead className="text-text-secondary">
            <tr className="border-b border-text-primary [&_th]:pb-2 [&_th]:font-medium">
              <th className="text-left">Description</th>
              <th className={cn(right, "pl-3")}>Qty</th>
              <th className={cn(right, "pl-4 max-lg:hidden")}>Unit price</th>
              <th className={cn(right, "pl-4")}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line, index) => (
              <tr
                key={index}
                className="border-b border-border-strong align-top [&_td]:py-3"
              >
                <td>
                  <div className="flex gap-2">
                    <RepyxMark size={20} className="max-lg:hidden" />
                    <div className="flex flex-col gap-0.5">
                      <p className="font-medium">{line.title}</p>
                      {line.details.map((detail) => (
                        <p key={detail} className="text-text-secondary">
                          {detail}
                        </p>
                      ))}
                    </div>
                  </div>
                </td>
                <td className={cn(right, "pl-3")}>{line.quantity}</td>
                <td className={cn(right, "pl-4 max-lg:hidden")}>
                  {money(line.unitPrice)}
                </td>
                <td className={cn(right, "pl-4")}>{money(line.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto w-full max-w-66 text-caption">
          {totals.map(([label, value, strong]) => (
            <div
              key={label}
              className={cn(
                "flex justify-between py-2",
                strong
                  ? "border-t border-text-primary font-medium text-text-primary"
                  : "text-text-secondary",
              )}
            >
              <dt>{label}</dt>
              <dd className="text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
        {invoice.paidAt && invoice.card && (
          <Note icon={Check}>
            Paid in full on {dates.date(invoice.paidAt)} with{" "}
            {invoice.card.brand} ending in {invoice.card.last4}.
            {invoice.receiptNumber && ` Receipt ${invoice.receiptNumber}.`}
          </Note>
        )}
        <div className="mt-auto flex flex-col gap-1 border-t border-border-strong pt-3 text-caption text-text-secondary">
          <p>Questions about this invoice? {invoice.from.email}</p>
          <p>View and download all invoices at {hostOf(links.account)}</p>
        </div>
      </div>
    </Card>
  );
}

function Summary({ invoice }: { invoice: InvoiceDetail }) {
  const { dates } = useBusiness();
  const { paidAt } = invoice;
  const rows: [string, ReactNode][] = [
    paidAt
      ? ["Paid on", dates.date(paidAt)]
      : ["Due date", dates.date(invoice.dueAt)],
    ["Payment method", cardText(invoice)],
    ["Billing period", usePeriod(invoice)],
    ["Product", `Repyx, ${invoice.description}`],
    ...(invoice.receiptNumber
      ? ([["Receipt", invoice.receiptNumber]] as [string, ReactNode][])
      : []),
  ];
  return (
    <Section title="Summary" badge={<InvoiceBadge status={invoice.status} />}>
      <div className="flex flex-col gap-1 px-3.5 py-3 lg:px-4">
        <p className="text-label text-text-secondary">
          {paidAt ? "Amount paid" : "Amount due"}
        </p>
        <p className="text-number-large text-text-primary">
          {money(paidAt ? invoice.amountPaid : invoice.amountDue)}
        </p>
      </div>
      <dl>
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between gap-3 border-t border-border px-3.5 py-2.5 text-body-small lg:px-4"
          >
            <dt className="shrink-0 text-text-secondary">{label}</dt>
            <dd className="text-right text-text-primary">{value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function History({ invoice }: { invoice: InvoiceDetail }) {
  const { dates } = useBusiness();
  return (
    <Section title="History" footer="Logged by Linnium, automatic charge">
      <ol className="divide-y divide-border">
        {invoice.history.map(({ at, text }, index) => (
          <li key={index} className="flex gap-2.5 px-3.5 py-2.5 lg:px-4">
            <span
              aria-hidden
              className={cn(
                "mt-1.5 size-2 shrink-0 rounded-full",
                invoice.paidAt ? "bg-success" : "bg-text-secondary",
              )}
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-body-small break-words text-text-primary">
                {text}
              </p>
              <time dateTime={at} className="text-caption text-text-secondary">
                {dates.shortDate(at)}, {dates.time(at)}
              </time>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
