// Placeholder prices and business rules, for display only (AC-10). The backend
// owns the real values. Sources are noted beside each group.

export type RepyxPlan = {
  id: string;
  name: string;
  pricePerLocation: number;
  isStartingPrice?: boolean;
  minLocations?: number;
  maxLocations?: number;
};

/** Free covers one location and Scale starts at four. */
export const planFits = (
  { minLocations = 0, maxLocations = Infinity }: RepyxPlan,
  locationCount: number,
) => locationCount >= minLocations && locationCount <= maxLocations;

export const appConfig = {
  /**
   * Repyx site lineup (ADR FLE-02), in US dollars per location per month.
   * The Figma files still draw an older lineup. Do not copy prices from them.
   */
  repyxPlans: [
    { id: "free", name: "Free", pricePerLocation: 0, maxLocations: 1 },
    { id: "base", name: "Base", pricePerLocation: 79 },
    { id: "pro", name: "Pro", pricePerLocation: 200 },
    {
      id: "scale",
      name: "Scale",
      pricePerLocation: 240,
      /** Show as "from $240". */
      isStartingPrice: true,
      minLocations: 4,
    },
  ] satisfies RepyxPlan[],
  /**
   * Paying yearly may get a discount, never free months (Dec 24, 2026). The
   * size is not decided. Null hides every mention of a discount.
   */
  yearlyDiscountPercent: null as number | null,
  /**
   * Not decided: whether plans limit or charge for staff. Null hides every
   * mention of it. See docs/open-items.md.
   */
  staffPricing: null as string | null,

  /** Security page. 30 days and 30 minutes are the defaults (Dec 24, 2026). */
  security: {
    sessionDayChoices: [7, 14, 30, 90],
    idleMinuteChoices: [15, 30, 60],
    /** Days until a new two-step rule starts. Figma only shows 7. */
    twoStepStartDayChoices: [0, 7, 14, 30],
    twoStepStartDays: 7,
  },

  /** HQ file, Billing rules 44:771. */
  billing: {
    retryDaysAfterDecline: [3, 7],
    gracePeriodDays: 14,
    reopenClosedAccountDays: 30,
    dataKeptAfterCancelDays: 90,
    priceChangeNoticeDays: 30,
  },

  /** Invite and Transfer ownership dialogs. */
  invites: { expireAfterDays: 7, perSend: 20 },

  trial: {
    lengthDays: 14,
    viewOnlyYearsBeforeClose: 2,
  },

  /** Internal handoff doc, sections 1.4 and 6. */
  support: { startWithinHours: 4, closeWithinDays: 2 },
  activityLogYears: 2,
} as const;
