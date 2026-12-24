const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** Whole US cents to "$158.00". */
export const money = (cents: number) => usd.format(cents / 100);

/** "$79" when there are no cents, otherwise "$79.50". */
export const shortMoney = (cents: number) => money(cents).replace(/\.00$/, "");

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/** Adds a period unless the name already ends in one, as "Co." does. */
export const endSentence = (name: string) =>
  name.endsWith(".") ? name : `${name}.`;

const DAY = 86_400_000;

/** Dates in the business's own time zone, compared with the server's clock. */
export function createDateFormat(timeZone: string, now: string) {
  const make = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat("en-US", { timeZone, ...options });
    return (iso: string) => format.format(new Date(iso));
  };
  const date = make({ month: "short", day: "numeric", year: "numeric" });
  const shortDate = make({ month: "short", day: "numeric" });
  const month = make({ month: "long" });
  const time = make({ hour: "numeric", minute: "2-digit" });
  const preciseTime = make({
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
  const dayKey = make({ year: "numeric", month: "2-digit", day: "2-digit" });

  // "Eastern Time" reads as "Eastern" after a time of day.
  const zone = (
    new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longGeneric" })
      .formatToParts(new Date(now))
      .find(({ type }) => type === "timeZoneName")?.value ?? ""
  ).replace(/ Time$/, "");

  /** Whole calendar days from today. Negative is in the past. */
  const daysFromNow = (iso: string) =>
    Math.round((Date.parse(dayKey(iso)) - Date.parse(dayKey(now))) / DAY);

  const relativeDay = (iso: string) =>
    ({ 0: "Today", [-1]: "Yesterday" })[daysFromNow(iso)];

  return {
    date,
    shortDate,
    month,
    time,
    preciseTime,
    zone,
    dayKey,
    daysFromNow,
    relativeDay,
    /** "Today, 9:02 AM", "Yesterday, 4:15 PM", then "Dec 1, 2026". */
    when: (iso: string) => {
      const day = relativeDay(iso);
      return day ? `${day}, ${time(iso)}` : date(iso);
    },
    /** "2 hours ago" today, then "Yesterday", then "Dec 14, 2026". */
    ago: (iso: string) => {
      const day = relativeDay(iso);
      if (day !== "Today") return day ?? date(iso);
      const minutes = Math.max(
        1,
        Math.floor((Date.parse(now) - Date.parse(iso)) / 60_000),
      );
      return minutes < 60
        ? `${plural(minutes, "minute")} ago`
        : `${plural(Math.floor(minutes / 60), "hour")} ago`;
    },
  };
}
export type DateFormat = ReturnType<typeof createDateFormat>;
