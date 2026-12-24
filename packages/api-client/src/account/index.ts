import { z } from "zod";
import { request } from "../client";
import {
  activitySchema,
  billingSchema,
  businessSchema,
  invoicesSchema,
  locationsSchema,
  meSchema,
  notificationsSchema,
  productsSchema,
  searchSchema,
  securityRulesSchema,
  securitySchema,
  teamSchema,
  type SecurityRules,
} from "./schemas";

export * from "./schemas";

type Params = Record<string, string | number | undefined>;

function withQuery(path: `/${string}`, params: Params): `/${string}` {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query.size ? `${path}?${query}` : path;
}

const business = (id: string, path = "") =>
  `/businesses/${encodeURIComponent(id)}${path}` as const;

export const getMe = (signal?: AbortSignal) =>
  request("/me", meSchema, { signal });

export const getBusiness = (id: string, signal?: AbortSignal) =>
  request(business(id), businessSchema, { signal });

export const getProducts = (id: string, signal?: AbortSignal) =>
  request(business(id, "/products"), productsSchema, { signal });

export const updateProductEmails = (id: string, emailOnLaunch: boolean) =>
  request(
    business(id, "/products/emails"),
    z.object({ emailOnLaunch: z.boolean() }),
    { method: "PATCH", body: { emailOnLaunch } },
  );

export const getBilling = (id: string, signal?: AbortSignal) =>
  request(business(id, "/billing"), billingSchema, { signal });

export type InvoiceQuery = { status?: string; offset?: number; limit?: number };

export const getInvoices = (
  id: string,
  query: InvoiceQuery,
  signal?: AbortSignal,
) =>
  request(withQuery(business(id, "/invoices"), query), invoicesSchema, {
    signal,
  });

export const getTeam = (id: string, signal?: AbortSignal) =>
  request(business(id, "/team"), teamSchema, { signal });

export const getSecurity = (id: string, signal?: AbortSignal) =>
  request(business(id, "/security"), securitySchema, { signal });

export const updateSecurityRules = (
  id: string,
  changes: Partial<SecurityRules>,
) =>
  request(business(id, "/security/rules"), securityRulesSchema, {
    method: "PATCH",
    body: changes,
  });

/** A plain link, so the browser downloads the file. */
export const signInLogUrl = (id: string) =>
  `/api${business(id, "/security/sign-ins.csv")}`;

export type ActivityQuery = {
  q?: string;
  area?: string;
  person?: string;
  product?: string;
  /** Leave out for everything that is kept. */
  days?: string;
  limit?: number;
};

export const getActivity = (
  id: string,
  query: ActivityQuery & { cursor?: string },
  signal?: AbortSignal,
) =>
  request(withQuery(business(id, "/activity"), query), activitySchema, {
    signal,
  });

export const activityCsvUrl = (id: string, query: ActivityQuery) =>
  `/api${withQuery(business(id, "/activity.csv"), query)}`;

export const getLocations = (id: string, signal?: AbortSignal) =>
  request(business(id, "/locations"), locationsSchema, { signal });

export const getNotifications = (id: string, signal?: AbortSignal) =>
  request(business(id, "/notifications"), notificationsSchema, { signal });

export const markNotificationsRead = (id: string) =>
  request(business(id, "/notifications/read"), notificationsSchema, {
    method: "POST",
  });

export const search = (id: string, q: string, signal?: AbortSignal) =>
  request(withQuery(business(id, "/search"), { q }), searchSchema, { signal });
