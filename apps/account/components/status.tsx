import type { Invoice, SubscriptionStatus } from "@linnium/api-client/account";
import { Badge, type BadgeTone } from "@linnium/ui";

const invoiceLooks: Record<Invoice["status"], [string, BadgeTone]> = {
  paid: ["Paid", "success"],
  due: ["Due", "warning"],
  "past-due": ["Past due", "error"],
  refunded: ["Refunded", "neutral"],
};

export function InvoiceBadge({ status }: { status: Invoice["status"] }) {
  const [label, tone] = invoiceLooks[status];
  return <Badge tone={tone}>{label}</Badge>;
}

const subscriptionLooks: Record<SubscriptionStatus, [string, BadgeTone]> = {
  active: ["Active", "success"],
  trialing: ["Trial", "info"],
  "past-due": ["Payment due", "warning"],
  canceled: ["Canceled", "neutral"],
};

export function SubscriptionBadge({
  status,
  ending = false,
}: {
  status: SubscriptionStatus;
  /** Canceled, but paid for until a later date. */
  ending?: boolean;
}) {
  const [label, tone] = subscriptionLooks[ending ? "canceled" : status];
  return <Badge tone={tone}>{label}</Badge>;
}
