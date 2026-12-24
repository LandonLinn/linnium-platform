"use client";

import {
  cancelSubscription,
  changePlan,
  saveCard,
  setUpCard,
  undoCancellation,
  type Billing,
  type Subscription,
} from "@linnium/api-client/account";
import {
  appConfig,
  planFits,
  type RepyxPlan,
} from "@linnium/config/app-config";
import {
  Badge,
  Field,
  Input,
  Note,
  RepyxMark,
  Select,
  Skeleton,
  TextButton,
  useToast,
} from "@linnium/ui";
import { useQuery } from "@tanstack/react-query";
import { Box, FileText, ShieldCheck, Users } from "lucide-react";
import { useState } from "react";
import { useBusiness } from "@/components/business-provider";
import { RadioCard } from "@/components/radio-card";
import { money, plural, shortMoney } from "@/lib/format";
import {
  formatCardNumber,
  formatExpiry,
  isCardNumber,
  mockCardToken,
  readExpiry,
} from "@/lib/mock-card";
import {
  cancelReasons,
  intervalSuffix,
  listPrice,
  planDetail,
  planName,
} from "@/lib/plan-copy";
import { keys, useBilling, usePlanPreview } from "@/lib/queries";
import { useCenteredDialogs } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";
import {
  Breakdown,
  ConfirmDialog,
  Consequences,
  FormDialog,
} from "./form-dialog";
import { focusFirstError, readText } from "./form-values";
import { useOpenDialog } from "./provider";

const plans: RepyxPlan[] = appConfig.repyxPlans;
type Interval = Subscription["interval"];

/** Figma 10:792 and 59:1783 */
export function ChangePlanDialog({
  planId,
  close,
}: {
  planId?: string;
  close: () => void;
}) {
  const billing = useBilling().data;
  const subscription = billing?.subscriptions[0];
  if (!billing || !subscription) return null;
  return (
    <PlanForm
      billing={billing}
      subscription={subscription}
      startWith={planId ?? subscription.planId}
      close={close}
    />
  );
}

function PlanForm({
  billing,
  subscription,
  startWith,
  close,
}: {
  billing: Billing;
  subscription: Subscription;
  startWith: string;
  close: () => void;
}) {
  const { dates } = useBusiness();
  const centered = useCenteredDialogs();
  const toast = useToast();
  const [planId, setPlanId] = useState(startWith);
  const [interval, setInterval] = useState<Interval>(subscription.interval);
  const { product, locationCount } = subscription;
  const changed =
    planId !== subscription.planId || interval !== subscription.interval;
  const preview = usePlanPreview(
    product,
    changed ? { planId, interval } : null,
  );
  const save = useSave({
    save: (id, choice: { planId: string; interval: Interval }) =>
      changePlan(id, product, choice),
    into: keys.billing,
    onSaved: () => {
      close();
      // TODO(copy): the plan change toast is not drawn.
      toast({
        title: `Repyx is now on ${planName(planId)}`,
        detail: "Logged in Activity. The change took effect right away.",
      });
    },
  });
  const data = preview.data;
  const card = billing.paymentMethod;
  const current = planName(subscription.planId);
  const discount = appConfig.yearlyDiscountPercent;
  const waiting = <Skeleton className="my-1 w-15" />;

  return (
    <FormDialog
      title="Change your Repyx plan"
      mobileTitle="Change plan"
      description="Changes take effect right away. We charge or credit the difference for the rest of this billing period."
      mobileDescription={
        <div>
          <p className="text-card-title text-text-primary">Repyx</p>
          <p className="text-caption text-text-secondary">
            Changes take effect right away
          </p>
        </div>
      }
      size="large"
      mark={<RepyxMark />}
      what="the plan"
      error={save.error ?? preview.error}
      pending={save.isPending}
      disabled={!changed || !data}
      onSubmit={() => save.mutate({ planId, interval })}
      submit="Confirm change"
      hint="Plan changes are logged in Activity."
      mobileHint={null}
      aboveSubmit={
        changed && (
          <div className="flex items-center justify-between text-body-small text-text-secondary">
            Due today
            <span className="text-number text-text-primary">
              {data ? money(data.dueToday) : waiting}
            </span>
          </div>
        )
      }
    >
      <fieldset className="flex shrink-0 rounded-lg border border-border bg-surface-subtle p-1">
        <legend className="sr-only">How often you pay</legend>
        {(["month", "year"] as const).map((value) => (
          <label
            key={value}
            className="flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-sm text-body-small font-medium text-text-secondary has-checked:bg-surface-card has-checked:text-text-primary has-focus-visible:outline-2 has-focus-visible:outline-focus max-md:min-h-10"
          >
            <input
              type="radio"
              name="interval"
              checked={interval === value}
              onChange={() => setInterval(value)}
              className="sr-only"
            />
            {value === "month" ? "Monthly" : "Yearly"}
            {value === "year" && discount && (
              <Badge tone="success" dot={false}>
                {discount}% off
              </Badge>
            )}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Plan</legend>
        {plans.map((plan) => {
          const fits = planFits(plan, locationCount);
          const count = fits ? locationCount : (plan.minLocations ?? 1);
          return (
            <RadioCard
              key={plan.id}
              name="plan"
              value={plan.id}
              checked={planId === plan.id}
              disabled={!fits}
              onSelect={() => setPlanId(plan.id)}
              title={plan.name}
              badge={
                plan.id === subscription.planId && (
                  <Badge>{centered ? "Current plan" : "Current"}</Badge>
                )
              }
              detail={planDetail(plan, interval)}
              trailing={
                <span className="shrink-0 text-body-small text-text-secondary">
                  {plan.isStartingPrice && "from "}
                  <span className="text-card-title text-text-primary lg:text-number">
                    {shortMoney(listPrice(plan, interval) * count)}
                  </span>{" "}
                  {intervalSuffix[interval]}
                </span>
              }
            />
          );
        })}
      </fieldset>
      {/* TODO(copy): prices above are for all locations, Figma has flat ones. */}
      <p className="text-caption text-text-secondary">
        Prices are for your {plural(locationCount, "location")}.
      </p>
      {changed && (
        <div aria-live="polite" className="flex flex-col gap-3.5">
          <Breakdown
            rows={[
              {
                label: data
                  ? `${planName(planId)}${centered ? " for" : ","} ${dates.shortDate(data.periodStart)} to ${dates.shortDate(data.periodEnd)}${centered ? " (prorated)" : ""}`
                  : `${planName(planId)}, prorated`,
                value: data ? money(data.charge) : waiting,
              },
              {
                label: `Credit for unused ${current} time`,
                value: data ? `−${money(data.credit)}` : waiting,
              },
              ...(centered
                ? [
                    {
                      label: "Due today",
                      value: data ? money(data.dueToday) : waiting,
                      strong: true,
                    },
                  ]
                : []),
              // TODO(copy): Figma does not show a downgrade.
              ...(data?.creditLeft
                ? [
                    {
                      label: "Credit toward your next invoice",
                      value: money(data.creditLeft),
                    },
                  ]
                : []),
              {
                label: data
                  ? `Next invoice, ${dates.date(data.nextInvoice.dueAt)}`
                  : "Next invoice",
                value: data ? money(data.nextInvoice.amount) : waiting,
              },
            ]}
          />
          <p className="text-caption text-text-secondary">
            {card && `Charged to ${card.brand} •••• ${card.last4}. `}
            You can switch back at any time.
            {!centered && " The change is logged in Activity."}
          </p>
        </div>
      )}
    </FormDialog>
  );
}

/** Figma 10:1098 and 59:1859. Also used for the first and the backup card. */
export function CardDialog({
  use,
  isFirst = false,
  close,
}: {
  use: "default" | "backup";
  isFirst?: boolean;
  close: () => void;
}) {
  const { me, business } = useBusiness();
  const centered = useCenteredDialogs();
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const setup = useQuery({
    queryKey: ["card-setup", business.id],
    queryFn: () => setUpCard(business.id),
    staleTime: Infinity,
    gcTime: 0,
  });
  const save = useSave({
    save: (id, card: { token: string; brand: string; last4: string }) =>
      saveCard(id, { token: card.token, use }),
    into: keys.billing,
    onSaved: (_, { brand, last4 }) => {
      close();
      // TODO(copy): only "Card updated" is drawn.
      toast({
        title:
          use === "backup"
            ? "Backup card added"
            : isFirst
              ? "Card added"
              : "Card updated",
        detail:
          use === "backup"
            ? `We only charge the ${brand} ending in ${last4} if your main card is declined.`
            : `${brand} ending in ${last4} is now the default for all products.`,
      });
    },
  });
  // TODO: the real card fields come from the payment processor's library,
  // which is not an approved dependency yet. See docs/open-items.md.
  const ready = setup.data?.provider === "mock";

  // TODO(copy): Figma has no wording for card errors.
  function submit(form: HTMLFormElement) {
    const text = readText(form);
    const filled = (name: string, pattern: RegExp) => pattern.test(text(name));
    const next: Record<string, string> = {};
    if (!filled("card-name", /./)) next.name = "Enter the name on the card.";
    if (!isCardNumber(number)) next.number = "Check the card number.";
    if (!readExpiry(expiry, me.now)) next.expiry = "Check the expiry.";
    if (!filled("card-code", /^\d{3,4}$/)) next.code = "Check the code.";
    if (!filled("card-zip", /^\d{5}(-\d{4})?$/)) next.zip = "Check the ZIP.";
    setErrors(next);
    if (focusFirstError(form, next)) return;
    save.mutate(mockCardToken({ number, expiry }, me.now));
  }

  const backup =
    "We charge this card only if your main card is declined. It covers every Linnium product on this account.";
  const title =
    use === "backup"
      ? "Add a backup card"
      : isFirst
        ? "Add a payment method"
        : "Update payment method";
  return (
    <FormDialog
      title={title}
      mobileTitle={
        use === "backup" ? "Add backup" : isFirst ? "Add card" : "Update card"
      }
      // TODO(copy): the backup and first card versions are not drawn.
      description={
        use === "backup"
          ? backup
          : isFirst
            ? "This card pays for every Linnium product on this account."
            : "This card pays for every Linnium product on this account. The old card is removed once the new one is saved."
      }
      mobileDescription={
        use === "backup"
          ? backup
          : `This card pays for every Linnium product on ${business.name}.${isFirst ? "" : " The old card is removed once this one is saved."}`
      }
      size="small"
      what="the card"
      error={save.error ?? setup.error}
      pending={save.isPending}
      disabled={!ready}
      onSubmit={(event) => submit(event.currentTarget)}
      submit="Save card"
    >
      {setup.data && !ready ? (
        <Note tone="info">
          TODO(copy): card entry opens here once the payment processor is
          connected.
        </Note>
      ) : (
        <>
          <Field label="Name on card" error={errors.name}>
            <Input
              name="card-name"
              autoComplete="cc-name"
              placeholder="Jamie Parker"
            />
          </Field>
          <Field label="Card number" error={errors.number}>
            <Input
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 1234 1234 1234"
              value={number}
              onChange={(event) =>
                setNumber(formatCardNumber(event.target.value))
              }
            />
          </Field>
          <div className="grid grid-cols-3 items-start gap-3">
            <Field label="Expiry" error={errors.expiry}>
              <Input
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="Mm / Yy"
                value={expiry}
                onChange={(event) =>
                  setExpiry(formatExpiry(event.target.value))
                }
              />
            </Field>
            <Field
              label={centered ? "Security code" : "CVC"}
              error={errors.code}
            >
              <Input
                name="card-code"
                inputMode="numeric"
                autoComplete="cc-csc"
                maxLength={4}
                placeholder={centered ? "CVC" : "123"}
              />
            </Field>
            <Field label={centered ? "ZIP code" : "ZIP"} error={errors.zip}>
              <Input
                name="card-zip"
                inputMode="numeric"
                autoComplete="billing postal-code"
                maxLength={10}
                placeholder="30303"
              />
            </Field>
          </div>
        </>
      )}
      <Note icon={ShieldCheck}>
        {centered
          ? "Card details go straight to our payment processor (Stripe). Linnium never stores your full card number."
          : "Card details go straight to Stripe. Linnium never stores your full card number."}
      </Note>
    </FormDialog>
  );
}

/** Figma 60:7989 and 60:10588 */
export function CancelPlanDialog({ close }: { close: () => void }) {
  const { dates } = useBusiness();
  const centered = useCenteredDialogs();
  const toast = useToast();
  const openDialog = useOpenDialog();
  const [reason, setReason] = useState<string>();
  const subscription = useBilling().data?.subscriptions[0];
  const product = "repyx";
  const undo = useSave({
    save: (id) => undoCancellation(id, product),
    into: keys.billing,
  });
  const save = useSave({
    save: (id) => cancelSubscription(id, product, reason ?? null),
    into: keys.billing,
    onSaved: () => {
      close();
      // TODO(copy): no toast is drawn for this.
      toast({
        title: "Repyx is canceled",
        detail: `It keeps working until ${ends}. Logged in Activity.`,
        action: {
          label: "Undo",
          altText: "Keep Repyx from the Billing page",
          onClick: () => undo.mutate(undefined),
          undo: true,
        },
      });
    },
  });
  if (!subscription) return null;
  const ends = dates.date(subscription.renewsAt);
  const plan = planName(subscription.planId);
  const smaller = plans.findLast(
    (option) =>
      listPrice(option, "month") < subscription.pricePerLocation &&
      planFits(option, subscription.locationCount),
  );
  return (
    <ConfirmDialog
      title="Cancel Repyx?"
      description={`Your ${plan} plan stays active until ${ends}. You won’t be charged again.`}
      leading="warning"
      danger
      what="the cancellation"
      error={save.error}
      pending={save.isPending}
      onSubmit={() => save.mutate(undefined)}
      submit="Cancel subscription"
      cancel="Keep Repyx"
    >
      <div className="flex flex-col gap-3">
        <h3 className="text-label text-text-secondary">After {ends}</h3>
        <Consequences
          items={[
            [Box, "Staff and members can’t use Repyx"],
            [
              FileText,
              `Your data is kept for ${appConfig.billing.dataKeptAfterCancelDays} days, so you can export it or come back`,
            ],
            [Users, "Your Linnium sign-in, team and invoices stay here"],
          ]}
        />
      </div>
      <Field
        label="Why are you canceling? (optional)"
        helper="This helps us improve Repyx. It doesn’t change anything."
      >
        <Select
          placeholder="Choose a reason"
          value={reason ?? ""}
          onValueChange={setReason}
          options={cancelReasons}
        />
      </Field>
      {smaller && (
        <Note tone="info">
          <div className="flex items-center justify-between gap-3">
            {/* TODO(copy): rewritten for per-location prices. */}
            <span>
              Need less? {smaller.name} is{" "}
              {shortMoney(listPrice(smaller, "month"))} a month for{" "}
              {smaller.maxLocations === 1 ? "1 location" : "each location"}.
            </span>
            {centered && (
              <TextButton
                onClick={() =>
                  openDialog({ name: "change-plan", planId: smaller.id })
                }
              >
                Switch to {smaller.name}
              </TextButton>
            )}
          </div>
        </Note>
      )}
    </ConfirmDialog>
  );
}
