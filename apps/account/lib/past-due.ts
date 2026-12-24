import type { Billing } from "@linnium/api-client/account";
import { appConfig } from "@linnium/config/app-config";

const DAY = 86_400_000;
const { retryDaysAfterDecline, gracePeriodDays } = appConfig.billing;

/** The dates that follow a declined charge, from the billing rules (AC-10). */
export function pastDueDates(
  { declinedAt }: NonNullable<Billing["pastDue"]>,
  now: string,
) {
  const after = (days: number) =>
    new Date(Date.parse(declinedAt) + days * DAY).toISOString();
  const retries = retryDaysAfterDecline.map(after);
  return {
    retries,
    /** Null once every automatic try is used. */
    nextRetry: retries.find((at) => at > now) ?? null,
    graceEnds: after(gracePeriodDays),
  };
}
