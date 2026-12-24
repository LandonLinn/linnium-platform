"use client";

import {
  getActivity,
  getBilling,
  getBusiness,
  getInvoices,
  getLocations,
  getNotifications,
  getProducts,
  getSecurity,
  getTeam,
  type ActivityQuery,
  type InvoiceQuery,
} from "@linnium/api-client/account";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useBusiness } from "@/components/business-provider";

/** Every key starts with the business, so switching never mixes data. */
export const keys = {
  details: (id: string) => ["business", id, "details"] as const,
  products: (id: string) => ["business", id, "products"] as const,
  billing: (id: string) => ["business", id, "billing"] as const,
  invoices: (id: string) => ["business", id, "invoices"] as const,
  team: (id: string) => ["business", id, "team"] as const,
  security: (id: string) => ["business", id, "security"] as const,
  activity: (id: string) => ["business", id, "activity"] as const,
  locations: (id: string) => ["business", id, "locations"] as const,
  notifications: (id: string) => ["business", id, "notifications"] as const,
  search: (id: string) => ["business", id, "search"] as const,
};

function useForBusiness<T>(
  key: (id: string) => readonly unknown[],
  load: (id: string, signal: AbortSignal) => Promise<T>,
) {
  const { id } = useBusiness().business;
  return useQuery({
    queryKey: key(id),
    queryFn: ({ signal }) => load(id, signal),
  });
}

export const useDetails = () => useForBusiness(keys.details, getBusiness);
export const useProducts = () => useForBusiness(keys.products, getProducts);
export const useBilling = () => useForBusiness(keys.billing, getBilling);
export const useTeam = () => useForBusiness(keys.team, getTeam);
export const useSecurity = () => useForBusiness(keys.security, getSecurity);
export const useLocations = () => useForBusiness(keys.locations, getLocations);
export const useNotifications = () =>
  useForBusiness(keys.notifications, getNotifications);

export function useInvoices(query: InvoiceQuery) {
  const { id } = useBusiness().business;
  return useQuery({
    queryKey: [...keys.invoices(id), query],
    queryFn: ({ signal }) => getInvoices(id, query, signal),
    // Keep the old rows while the next page or filter loads.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === id ? previous : undefined,
  });
}

export function useActivity(query: ActivityQuery) {
  const { id } = useBusiness().business;
  return useInfiniteQuery({
    queryKey: [...keys.activity(id), query],
    queryFn: ({ signal, pageParam }) =>
      getActivity(id, { ...query, cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === id ? previous : undefined,
  });
}
