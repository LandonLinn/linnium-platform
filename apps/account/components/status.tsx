import type { Invoice, Subscription } from "@linnium/api-client/account";
import { Badge, type BadgeTone } from "@linnium/ui";

const invoiceLooks: Record<Invoice["status"], [string, BadgeTone]> = {
  paid: ["Paid", "success"],
  due: ["Due", "warning"],
  refunded: ["Refunded", "neutral"],
};

export function InvoiceBadge({ status }: { status: Invoice["status"] }) {
  const [label, tone] = invoiceLooks[status];
  return <Badge tone={tone}>{label}</Badge>;
}

const subscriptionLooks: Record<Subscription["status"], [string, BadgeTone]> = {
  active: ["Active", "success"],
  trialing: ["Trial", "info"],
  "past-due": ["Past due", "error"],
  canceled: ["Canceled", "neutral"],
};

export function SubscriptionBadge({
  status,
}: {
  status: Subscription["status"];
}) {
  const [label, tone] = subscriptionLooks[status];
  return <Badge tone={tone}>{label}</Badge>;
}
