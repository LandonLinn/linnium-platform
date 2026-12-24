import { appConfig } from "@linnium/config/app-config";
import {
  permissions,
  type ActivityEvent,
  type Billing,
  type BusinessDetails,
  type Invoice,
  type Location,
  type Notification,
  type Permission,
  type Products,
  type Role,
  type Security,
  type Subscription,
  type Team,
} from "./schemas";

// Sample data from the Figma screens. The designs use an older plan lineup, so
// plan names and amounts here follow app-config: Base, two locations.

/** Eastern Standard Time to UTC. */
const et = (local: string) => new Date(`${local}-05:00`).toISOString();

/** "Today" in the designs. */
export const now = et("2026-12-18T12:30:00");

const plan = appConfig.repyxPlans.find(({ id }) => id === "base")!;
const perLocation = plan.pricePerLocation * 100;
const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const allow = (...list: Permission[]) => list;

export const roles: Role[] = [
  {
    id: "owner",
    name: "Owner",
    description: null,
    isCustom: false,
    permissions: [...permissions],
  },
  {
    id: "admin",
    name: "Admin",
    description: null,
    isCustom: false,
    permissions: allow(
      "products.open",
      "billing.view",
      "team.invite",
      "team.roles",
      "security.manage",
      "business.manage",
    ),
  },
  {
    id: "billing",
    name: "Billing",
    description: null,
    isCustom: false,
    permissions: allow("products.open", "billing.view", "billing.manage"),
  },
  {
    id: "member",
    name: "Member",
    description: null,
    isCustom: false,
    permissions: allow("products.open"),
  },
  {
    id: "office-manager",
    name: "Office manager",
    description:
      "Handles scheduling and new staff. No plan or payment changes.",
    isCustom: true,
    permissions: allow("products.open", "billing.view", "team.invite"),
  },
];

export const locations: Location[] = [
  {
    id: "midtown",
    name: "Northside Midtown",
    isMain: true,
    street: "123 Peachtree St NE",
    city: "Atlanta",
    state: "GA",
    postalCode: "30303",
    phone: "(404) 555-0142",
    timeZone: "America/New_York",
    products: ["repyx"],
    status: "active",
  },
  {
    id: "decatur",
    name: "Northside Decatur",
    isMain: false,
    street: "215 Church St",
    city: "Decatur",
    state: "GA",
    postalCode: "30030",
    phone: "(404) 555-0187",
    timeZone: "America/New_York",
    products: ["repyx"],
    status: "active",
  },
];

export const businessDetails: BusinessDetails = {
  id: "northside",
  name: "Northside Fitness",
  type: "Gym",
  website: "northsidefit.com",
  phone: "(404) 555-0142",
  supportEmail: "hello@northsidefit.com",
  logoUrl: null,
  billing: {
    legalName: "Northside Fitness LLC",
    street: "123 Peachtree St NE",
    city: "Atlanta",
    state: "GA",
    postalCode: "30303",
    contactName: "Jamie Parker",
    contactEmail: "jamie@northsidefit.com",
    invoiceEmail: "billing@northsidefit.com",
    taxId: null,
  },
  region: {
    timeZone: "America/New_York",
    city: "Atlanta",
    currency: "USD",
    dateFormat: "month-first",
    weekStartsOn: "monday",
  },
};

export const subscription: Subscription = {
  product: "repyx",
  planId: plan.id,
  status: "active",
  interval: "month",
  pricePerLocation: perLocation,
  locationCount: locations.length,
  total: perLocation * locations.length,
  renewsAt: et("2027-01-01T00:00:00"),
  endsAt: null,
  addOns: [],
};

export const products: Products = {
  products: [
    {
      product: "repyx",
      status: subscription.status,
      subscription,
      operational: true,
      updates: [
        {
          id: "waitlists",
          at: et("2026-12-10T09:00:00"),
          title: "Waitlists for full classes",
          body: "Members join a waitlist and get the spot automatically when one opens.",
        },
        {
          id: "ipad",
          at: et("2026-11-21T09:00:00"),
          title: "Faster check-in on iPad",
          body: "Front desk check-in now works offline and syncs when you reconnect.",
        },
        {
          id: "reasons",
          at: et("2026-11-03T09:00:00"),
          title: "Cancellation reasons",
          body: "See why members cancel, right from the member profile.",
        },
      ],
    },
  ],
  emailOnLaunch: true,
};

export const billing: Billing = {
  nextInvoice: { amount: subscription.total, dueAt: subscription.renewsAt },
  monthlyTotal: subscription.total,
  balanceDue: 0,
  pastDue: null,
  paymentMethod: {
    brand: "Visa",
    last4: "4242",
    expMonth: 1,
    expYear: 2027,
    expiringSoon: true,
  },
  backupPaymentMethod: null,
  subscriptions: [subscription],
};

const monthName = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "America/New_York",
});

/** Feb to Dec 2026. The second location joined on Oct 14. */
export const invoices: Invoice[] = [
  ...Array.from({ length: 11 }, (_, index) => {
    const month = index + 2;
    const issuedAt = new Date(Date.UTC(2026, month - 1, 1, 12)).toISOString();
    return {
      issuedAt,
      description: `${plan.name} plan, ${monthName.format(new Date(issuedAt))}`,
      amount: month > 10 ? perLocation * 2 : perLocation,
      status: month === 9 ? ("refunded" as const) : ("paid" as const),
    };
  }),
  {
    issuedAt: new Date(Date.UTC(2026, 9, 14, 12)).toISOString(),
    description: "Decatur location, prorated",
    amount: Math.round((perLocation * 18) / 31),
    status: "paid" as const,
  },
]
  .sort((a, b) => a.issuedAt.localeCompare(b.issuedAt))
  .map((invoice, index) => {
    const number = `INV-2026-${String(index + 1).padStart(3, "0")}`;
    return { id: number, number, product: "repyx" as const, ...invoice };
  })
  .reverse();

export const team: Team = {
  members: [
    {
      id: "jamie",
      name: "Jamie Parker",
      email: "jamie@northsidefit.com",
      roleId: "owner",
      access: { product: "repyx", roleName: "Owner" },
      twoStep: true,
      lastActiveAt: null,
    },
    {
      id: "maria",
      name: "Maria Reyes",
      email: "maria@northsidefit.com",
      roleId: "admin",
      access: { product: "repyx", roleName: "Manager" },
      twoStep: true,
      lastActiveAt: et("2026-12-18T10:30:00"),
    },
    {
      id: "taylor",
      name: "Taylor Lee",
      email: "taylor@northsidefit.com",
      roleId: "office-manager",
      access: { product: "repyx", roleName: "Front desk" },
      twoStep: true,
      lastActiveAt: et("2026-12-17T16:15:00"),
    },
    {
      id: "alex",
      name: "Alex Kim",
      email: "alex@northsidefit.com",
      roleId: "billing",
      access: null,
      twoStep: false,
      lastActiveAt: et("2026-12-14T18:51:00"),
    },
  ],
  invites: [
    {
      id: "sam",
      email: "sam.ortiz@northsidefit.com",
      name: "Sam Ortiz",
      roleId: "member",
      access: { product: "repyx", roleName: "Coach" },
      invitedBy: "Jamie Parker",
      invitedAt: et("2026-12-16T14:08:00"),
      expiresAt: et("2026-12-23T14:08:00"),
    },
  ],
  roles,
  productRoles: { repyx: ["Manager", "Front desk", "Coach"] },
};

export const security: Security = {
  me: {
    emailVerified: true,
    passwordChangedAt: et("2026-09-12T12:00:00"),
    twoStep: true,
    passkeys: ["MacBook Pro", "iPhone"],
    backupCodesLeft: 8,
    backupCodesTotal: 10,
    lastSignIn: { at: et("2026-12-18T09:02:00"), location: "Atlanta, GA" },
  },
  rules: {
    requireTwoStep: false,
    twoStepStartsAt: null,
    googleSignIn: true,
    sessionDays: 30,
    idleMinutes: 30,
  },
  twoStepCoverage: {
    on: 3,
    total: 4,
    missing: [
      { name: "Alex Kim", email: "alex@northsidefit.com", roleName: "Billing" },
    ],
  },
  lastChange: {
    at: et("2026-11-20T11:00:00"),
    summary: "Google sign-in turned on by Jamie",
    shortSummary: "Google sign-in on",
  },
  sessions: [
    {
      id: "s1",
      device: "Chrome on macOS",
      deviceType: "computer",
      isCurrent: true,
      usedFor: "Repyx and Linnium account",
      person: "Jamie Parker",
      location: "Atlanta, GA",
      lastActiveAt: null,
    },
    {
      id: "s2",
      device: "Safari on iPhone",
      deviceType: "phone",
      isCurrent: false,
      usedFor: "Repyx",
      person: "Jamie Parker",
      location: "Atlanta, GA",
      lastActiveAt: et("2026-12-18T09:30:00"),
    },
    {
      id: "s3",
      device: "Chrome on Windows",
      deviceType: "computer",
      isCurrent: false,
      usedFor: "Repyx",
      person: "Maria Reyes",
      location: "Marietta, GA",
      lastActiveAt: et("2026-12-18T10:30:00"),
    },
    {
      id: "s4",
      device: "Safari on iPad",
      deviceType: "tablet",
      isCurrent: false,
      usedFor: "Repyx front desk",
      person: "Taylor Lee",
      location: "Decatur, GA",
      lastActiveAt: et("2026-12-17T16:15:00"),
    },
    {
      id: "s5",
      device: "Edge on Windows",
      deviceType: "computer",
      isCurrent: false,
      usedFor: "Linnium account",
      person: "Alex Kim",
      location: "Charlotte, NC",
      lastActiveAt: et("2026-12-14T18:51:00"),
    },
  ],
  recentSignIns: [
    {
      id: "r1",
      type: "signed-in",
      at: et("2026-12-18T09:02:00"),
      person: "Jamie Parker",
      device: "Chrome on macOS",
      location: "Atlanta, GA",
      attempts: null,
    },
    {
      id: "r2",
      type: "new-device",
      at: et("2026-12-17T16:15:00"),
      person: "Taylor Lee",
      device: "Safari on iPad",
      location: "Decatur, GA",
      attempts: null,
    },
    {
      id: "r3",
      type: "failed",
      at: et("2026-12-14T18:51:00"),
      person: "alex@northsidefit.com",
      device: null,
      location: "Charlotte, NC",
      attempts: 3,
    },
    {
      id: "r4",
      type: "two-step-on",
      at: et("2026-12-02T10:15:00"),
      person: "Maria Reyes",
      device: null,
      location: null,
      attempts: null,
    },
  ],
};

const people = {
  jamie: {
    name: "Jamie Parker",
    email: "jamie@northsidefit.com",
    roleName: "Owner",
    device: "Chrome on macOS",
    location: "Atlanta, GA",
  },
  maria: {
    name: "Maria Reyes",
    email: "maria@northsidefit.com",
    roleName: "Admin",
    device: "Chrome on Windows",
    location: "Marietta, GA",
  },
  taylor: {
    name: "Taylor Lee",
    email: "taylor@northsidefit.com",
    roleName: "Office manager",
    device: "Safari on iPad",
    location: "Decatur, GA",
  },
  linnium: {
    name: "Linnium",
    email: null,
    roleName: null,
    device: null,
    location: null,
  },
};

/** Words between asterisks are the key facts. */
function event(
  local: string,
  person: keyof typeof people,
  sentence: string,
  area: ActivityEvent["area"],
  product: ActivityEvent["product"],
  change: ActivityEvent["change"] = null,
): Omit<ActivityEvent, "id"> {
  const { device, location, ...actor } = people[person];
  return {
    at: et(local),
    actor,
    text: sentence
      .split("*")
      .map((text, index) => ({ text, strong: index % 2 === 1 }))
      .filter(({ text }) => text),
    area,
    product,
    change,
    device,
    location,
  };
}

const eventIds = [
  "8Fh3kLpW2z",
  "2Kq9x7RmT4",
  "5Yb1cNvD6s",
  "9Jt4gQeX8a",
  "3Wm7uHrP1k",
];

const olderSignIns = Array.from({ length: 12 }, (_, index) => {
  const day = `2026-11-${30 - index}`;
  return [
    event(
      `${day}T17:05:00`,
      "taylor",
      "signed in from *Safari on iPad*",
      "security",
      "all",
    ),
    event(
      `${day}T09:12:00`,
      "maria",
      "signed in from *Chrome on Windows* in Marietta, GA",
      "security",
      "all",
    ),
    event(
      `${day}T08:47:00`,
      "jamie",
      "signed in from *Chrome on macOS* in Atlanta, GA",
      "security",
      "all",
    ),
  ];
}).flat();

const sam = { name: "Sam Ortiz", email: "sam.ortiz@northsidefit.com" };

/** What the sample Member sees. The owner's log has none of this. */
export const memberActivity: ActivityEvent[] = [
  ["2026-12-18T09:40:00", "signed in from Chrome on Windows", "security"],
  ["2026-12-17T18:12:00", "signed in from Safari on iPhone", "security"],
  [
    "2026-12-17T10:05:00",
    "joined Northside Fitness as a Member, with Repyx access as Coach",
    "team",
  ],
].map(([local = "", text = "", area], index) => ({
  id: `evt_member${index}`,
  at: et(local),
  actor: { ...sam, roleName: "Member" },
  text: [{ text, strong: false }],
  area: area as ActivityEvent["area"],
  product: "all",
  change: null,
  device: null,
  location: null,
}));

/** Newest first. Every event falls inside the last 30 days. */
export const activity: ActivityEvent[] = [
  event(
    "2026-12-18T10:24:00",
    "jamie",
    "created the custom role *Office manager*",
    "team",
    "account",
  ),
  event(
    "2026-12-18T10:22:14",
    "jamie",
    "changed *Taylor Lee*’s account role from Member to *Office manager*",
    "team",
    "account",
    { from: "Member", to: "Office manager" },
  ),
  event(
    "2026-12-18T09:02:00",
    "jamie",
    "signed in from *Chrome on macOS* in Atlanta, GA",
    "security",
    "all",
  ),
  event(
    "2026-12-17T16:15:00",
    "taylor",
    "signed in from a new device, *Safari on iPad*",
    "security",
    "all",
  ),
  event(
    "2026-12-17T11:40:00",
    "maria",
    "resent the invite to *sam.ortiz@northsidefit.com*",
    "team",
    "account",
  ),
  event(
    "2026-12-16T14:08:00",
    "jamie",
    "invited *sam.ortiz@northsidefit.com* as Member, with Repyx access as Coach",
    "team",
    "repyx",
  ),
  event(
    "2026-12-14T18:51:00",
    "linnium",
    "paused sign-in for *alex@northsidefit.com* for 15 minutes after 3 wrong passwords",
    "security",
    "all",
  ),
  event(
    "2026-12-02T10:15:00",
    "maria",
    "turned on *two-step verification*",
    "security",
    "all",
  ),
  event(
    "2026-12-01T00:00:00",
    "linnium",
    `charged *${dollars(subscription.total)}* to Visa •••• 4242 for *INV-2026-012*`,
    "billing",
    "repyx",
  ),
  event(
    "2026-11-28T15:20:00",
    "jamie",
    "invited *alex@northsidefit.com* with the Billing role",
    "team",
    "account",
  ),
  event(
    "2026-11-24T13:05:00",
    "maria",
    "edited the phone number for *Northside Decatur*",
    "business",
    "account",
  ),
  event(
    "2026-11-20T11:00:00",
    "jamie",
    "turned on *Google sign-in*",
    "security",
    "all",
  ),
  ...olderSignIns,
]
  .sort((a, b) => b.at.localeCompare(a.at))
  .map((entry, index) => ({
    ...entry,
    id: `evt_${eventIds[index] ?? `sample${String(index).padStart(4, "0")}`}`,
  }));

export const notifications: Notification[] = [
  {
    id: "n1",
    type: "card-expiring",
    title: "Your card expires in January",
    body: "Update your Visa ending in 4242 before the Jan 1 invoice.",
    at: et("2026-12-18T08:00:00"),
    read: false,
  },
  {
    id: "n2",
    type: "new-device",
    title: "New device for Taylor Lee",
    body: "Safari on iPad in Decatur, GA. If this wasn’t expected, sign it out.",
    at: et("2026-12-17T16:15:00"),
    read: false,
  },
  {
    id: "n3",
    type: "invite",
    title: "Invite not accepted yet",
    body: "sam.ortiz@northsidefit.com, expires in 5 days.",
    at: et("2026-12-17T09:00:00"),
    read: false,
  },
  {
    id: "n4",
    type: "new",
    title: "New in Repyx: class waitlists",
    body: "Members can join a waitlist when a class is full.",
    at: et("2026-12-10T09:00:00"),
    read: true,
  },
  {
    id: "n5",
    type: "invoice",
    title: "Invoice paid",
    body: `INV-2026-012 for ${dollars(subscription.total)}, charged to Visa •••• 4242.`,
    at: et("2026-12-01T00:00:00"),
    read: true,
  },
];
