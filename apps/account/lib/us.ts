import type { SelectOption } from "@linnium/ui";

const codes =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY";

export const stateOptions: SelectOption[] = codes
  .split(" ")
  .map((code) => ({ value: code, label: code }));

/** "America/New_York" to "Eastern Time". */
export const zoneName = (timeZone: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longGeneric" })
    .formatToParts(new Date())
    .find(({ type }) => type === "timeZoneName")?.value ?? timeZone;

const zones = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Phoenix",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
];

/** US time zones, plus the one already saved if it is somewhere else. */
export const zoneOptions = (current: string): SelectOption[] =>
  [...new Set([...zones, current])].map((zone) => ({
    value: zone,
    label: zoneName(zone),
  }));

export const addressLine = (address: {
  street: string;
  city: string;
  state: string;
  postalCode: string;
}) =>
  `${address.street}, ${address.city}, ${address.state} ${address.postalCode}`;
