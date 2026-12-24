"use client";

import { payInvoice, type Billing } from "@linnium/api-client/account";
import { Alert, Badge, Button, cn, useToast } from "@linnium/ui";
import { Check } from "lucide-react";
import { useBusiness } from "@/components/business-provider";
import { useOpenDialog } from "@/components/dialogs/provider";
import { Section } from "@/components/section";
import { money } from "@/lib/format";
import { pastDueDates } from "@/lib/past-due";
import { keys, useBilling } from "@/lib/queries";
import { useSaveFailed } from "@/lib/save-failed";
import { useDesktop } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";

/** Overview 41:3680 and Billing 41:3182. Shows nothing when all is paid. */
export function PaymentFailedAlert() {
  const { me, can, dates } = useBusiness();
  const desktop = useDesktop();
  const toast = useToast();
  const openDialog = useOpenDialog();
  const saveFailed = useSaveFailed();
  const pastDue = useBilling().data?.pastDue;
  const pay = useSave({
    save: payInvoice,
    into: keys.billing,
    onSaved: () =>
      // TODO(copy): no toast is drawn for this.
      toast({
        title: "Payment received",
        detail: "Everything is back to normal. Logged in Activity.",
      }),
  });
  if (!pastDue) return null;
  const amount = money(pastDue.amount);
  const { nextRetry, graceEnds } = pastDueDates(pastDue, me.now);
  const payNow = () =>
    pay.mutate(pastDue.invoiceId, {
      onError: () => saveFailed("the payment", payNow),
    });
  const declined = desktop
    ? `Your bank declined the charge on ${dates.date(pastDue.declinedAt)}.`
    : `Your bank declined it on ${dates.shortDate(pastDue.declinedAt)}.`;
  const retry =
    nextRetry &&
    (desktop
      ? `We’ll try again on ${dates.shortDate(nextRetry)}.`
      : `We’ll retry ${dates.shortDate(nextRetry)}.`);
  return (
    <Alert
      live
      tone="error"
      title={`Your ${amount} payment for Repyx didn’t go through`}
      actions={
        can("billing.manage") && (
          <>
            <Button
              variant="secondary"
              onClick={() => openDialog({ name: "card", use: "default" })}
            >
              Update card
            </Button>
            <Button disabled={pay.isPending} onClick={payNow}>
              Pay {amount} now
            </Button>
          </>
        )
      }
    >
      {[
        declined,
        retry,
        `Repyx keeps working fully until ${dates.shortDate(graceEnds)}${desktop ? ", so nothing changes for your members" : ""}.`,
      ]
        .filter(Boolean)
        .join(" ")}
    </Alert>
  );
}

type Step = { when: string; title: string; detail: string };

const retryNames = ["First retry", "Second retry", "Third retry"];

/** "What happens next", with every date from the billing rules (AC-10). */
export function WhatHappensNext({
  pastDue,
}: {
  pastDue: NonNullable<Billing["pastDue"]>;
}) {
  const { me, dates } = useBusiness();
  const desktop = useDesktop();
  const { retries, graceEnds } = pastDueDates(pastDue, me.now);
  const emailed = new Intl.ListFormat("en-US").format(
    pastDue.emailed.map(({ name, email }) =>
      email === me.email ? "you" : (name.split(" ")[0] ?? name),
    ),
  );
  const last = retries.length - 1;
  const steps: Step[] = [
    {
      when: pastDue.declinedAt,
      title: "Charge declined",
      detail: `${desktop ? "Your bank said no. " : ""}${emailed ? `We emailed ${emailed}.` : ""}`,
    },
    ...retries.map((when, index) => ({
      when,
      title: retryNames[index] ?? "Another retry",
      detail:
        index === last && index > 0
          ? "The last automatic try."
          : desktop
            ? "We try the same card again. You’ll get an email either way."
            : "Same card, tried again.",
    })),
    {
      when: graceEnds,
      title: "Grace period ends",
      detail: desktop
        ? "Repyx works fully until this date."
        : "Repyx works fully until then.",
    },
  ];
  // The first date still ahead is the one to watch.
  const next = steps.findIndex(({ when }) => when > me.now);
  const current = next === -1 ? steps.length : next;
  const all = [
    ...steps.map((step) => ({ ...step, label: dates.shortDate(step.when) })),
    {
      title: "Staff view only",
      detail: desktop
        ? "Staff can view but not edit in Repyx. Member check-in and member billing keep running."
        : "Member check-in and member billing keep running.",
      label: `After ${dates.shortDate(graceEnds)}`,
    },
  ];
  return (
    <Section
      title="What happens next"
      subtitle="Every step and date, so nothing catches you off guard."
      badge={<Badge tone="error">Past due</Badge>}
      footer={
        <p className="flex items-center gap-2">
          <Check aria-hidden className="size-5 shrink-0 text-success" />
          {desktop
            ? "Pay or update your card any time and everything goes back to normal right away. Nothing is ever deleted."
            : "Pay or update your card any time and everything goes back to normal. Nothing is deleted."}
        </p>
      }
    >
      <ol className="flex px-3.5 py-3.5 max-lg:flex-col lg:px-5 lg:py-4">
        {all.map((step, index) => {
          const done = index < current;
          const isNext = index === current;
          const isLast = index === all.length - 1;
          return (
            <li
              key={step.title}
              aria-current={isNext ? "step" : undefined}
              className="relative flex min-w-0 flex-1 gap-3 max-lg:pb-4 max-lg:last:pb-0 lg:flex-col lg:gap-2.5 lg:pr-5"
            >
              {!isLast && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute max-lg:top-3 max-lg:bottom-0 max-lg:left-1.25 max-lg:w-0.5 lg:top-1.25 lg:right-0 lg:left-0 lg:h-0.5",
                    done ? "bg-error" : "bg-border",
                  )}
                />
              )}
              <span
                aria-hidden
                className={cn(
                  "relative size-3 shrink-0 rounded-full border-2 max-lg:mt-0.5",
                  done
                    ? "border-error bg-error"
                    : cn(
                        "bg-surface-card",
                        isNext ? "border-navy" : "border-border-strong",
                      ),
                )}
              />
              <div className="flex flex-col gap-0.5">
                <p
                  className={cn(
                    "text-caption font-medium",
                    index === 0
                      ? "text-error"
                      : isNext
                        ? "text-text-primary"
                        : "font-normal text-text-secondary",
                  )}
                >
                  {step.label}
                </p>
                <h3 className="text-body-small font-medium text-text-primary">
                  {step.title}
                </h3>
                <p className="text-caption text-text-secondary">
                  {step.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
