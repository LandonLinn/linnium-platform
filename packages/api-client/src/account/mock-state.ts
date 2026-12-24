import type { MockContext } from "../server";
import * as sample from "./fixtures";
import type {
  ActivityEvent,
  Billing,
  BusinessDetails,
  Invoice,
  Location,
  Security,
  Subscription,
  Team,
} from "./schemas";

export type MockState = {
  now: string;
  details: BusinessDetails;
  locations: Location[];
  team: Team;
  billing: Billing;
  invoices: Invoice[];
  security: Security;
  activity: ActivityEvent[];
  updates: (typeof sample.products.products)[0]["updates"];
  emailOnLaunch: boolean;
  notifications: typeof sample.notifications;
};

/** Peak Climbing Co. is on a Repyx trial and has just started. */
export const peakId = "peak";

export const DAY = 86_400_000;
export const addDays = (iso: string, days: number) =>
  new Date(Date.parse(iso) + days * DAY).toISOString();

export function subscriptionOf(state: MockState): Subscription {
  return state.billing.subscriptions[0]!;
}

/** Keeps the totals in step with the plan and the locations that use it. */
export function repriceSubscription(state: MockState) {
  const subscription = subscriptionOf(state);
  const count = state.locations.filter(
    ({ status, products }) => status === "active" && products.includes("repyx"),
  ).length;
  subscription.locationCount = count;
  subscription.total = subscription.pricePerLocation * count;
  const months = subscription.interval === "year" ? 12 : 1;
  state.billing.monthlyTotal = Math.round(subscription.total / months);
  state.billing.nextInvoice = subscription.endsAt
    ? null
    : { amount: subscription.total, dueAt: subscription.renewsAt };
}

function northside(): MockState {
  return structuredClone({
    now: sample.now,
    details: sample.businessDetails,
    locations: sample.locations,
    team: sample.team,
    billing: sample.billing,
    invoices: sample.invoices,
    security: sample.security,
    activity: sample.activity,
    updates: sample.products.products[0]!.updates,
    emailOnLaunch: sample.products.emailOnLaunch,
    notifications: sample.notifications,
  });
}

/** Nothing has happened yet and the owner is the only person. */
function justStarted(): MockState {
  const state = northside();
  return {
    ...state,
    locations: [],
    team: {
      ...state.team,
      members: state.team.members.slice(0, 1),
      invites: [],
      roles: state.team.roles.filter(({ isCustom }) => !isCustom),
    },
    invoices: [],
    security: {
      ...state.security,
      sessions: state.security.sessions.slice(0, 1),
      twoStepCoverage: { on: 1, total: 1, missing: [] },
      lastChange: null,
      recentSignIns: [],
    },
    activity: [],
    updates: [],
    notifications: [],
  };
}

function peak(): MockState {
  const state = justStarted();
  state.details = {
    ...state.details,
    id: peakId,
    name: "Peak Climbing Co.",
    website: null,
    phone: null,
    supportEmail: null,
    billing: { ...state.details.billing, legalName: "Peak Climbing Co." },
  };
  state.locations = [
    {
      ...structuredClone(sample.locations[0]!),
      id: "peak-main",
      name: "Peak Climbing Co.",
    },
  ];
  state.team.members[0]!.roleId = "admin";
  state.billing.paymentMethod = null;
  subscriptionOf(state).status = "trialing";
  repriceSubscription(state);
  return state;
}

/** The Jan 1 charge was declined. */
function pastDue(): MockState {
  const state = northside();
  const declinedAt = "2027-01-01T05:00:00.000Z";
  const subscription = subscriptionOf(state);
  const number = "INV-2027-001";
  state.now = "2027-01-01T17:30:00.000Z";
  state.invoices.unshift({
    ...state.invoices[0]!,
    id: number,
    number,
    issuedAt: declinedAt,
    description: state.invoices[0]!.description.replace("December", "January"),
    amount: subscription.total,
    status: "past-due",
  });
  subscription.status = "past-due";
  subscription.renewsAt = "2027-02-01T05:00:00.000Z";
  repriceSubscription(state);
  state.billing.balanceDue = subscription.total;
  state.billing.pastDue = {
    invoiceId: number,
    amount: subscription.total,
    declinedAt,
    emailed: state.team.members
      .slice(0, 2)
      .map(({ name, email }) => ({ name, email })),
  };
  state.activity.unshift({
    id: "evt_declined01",
    at: declinedAt,
    actor: { name: "Linnium", email: null, roleName: null },
    text: [
      { text: "couldn’t charge Visa •••• 4242 for ", strong: false },
      { text: number, strong: true },
    ],
    area: "billing",
    product: "repyx",
    change: null,
    device: null,
    location: null,
  });
  return state;
}

// Kept on globalThis because pages and API routes are built as separate
// bundles. Changes last until the server restarts.
const store = globalThis as typeof globalThis & {
  linniumMock?: Map<string, MockState>;
};

export function mockState(
  businessId: string,
  scenario: string | null,
): MockState {
  const states = (store.linniumMock ??= new Map<string, MockState>());
  const kind =
    businessId === peakId
      ? "peak"
      : scenario === "empty" || scenario === "past-due"
        ? scenario
        : "northside";
  let state = states.get(kind);
  if (!state) {
    state = {
      peak,
      empty: justStarted,
      "past-due": pastDue,
      northside,
    }[kind]();
    states.set(kind, state);
  }
  return state;
}

/** Adds to the activity log. Words between asterisks are the key facts. */
export function record(
  state: MockState,
  actor: ActivityEvent["actor"],
  sentence: string,
  area: ActivityEvent["area"],
  change: ActivityEvent["change"] = null,
) {
  state.activity.unshift({
    id: `evt_new${String(state.activity.length).padStart(4, "0")}`,
    at: state.now,
    actor,
    text: sentence
      .split("*")
      .map((text, index) => ({ text, strong: index % 2 === 1 }))
      .filter(({ text }) => text),
    area,
    product: "account",
    change,
    device: null,
    location: null,
  });
}

export const actorOf = (
  { session }: Pick<MockContext, "session">,
  state: MockState,
): ActivityEvent["actor"] => ({
  name: session.name,
  email: session.email,
  roleName:
    state.team.roles.find(({ id }) => id === session.mockRole)?.name ?? null,
});
