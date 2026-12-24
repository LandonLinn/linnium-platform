"use client";

import {
  getMe,
  type Business,
  type Me,
  type Permission,
} from "@linnium/api-client/account";
import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { canSeePage, type PagePath } from "@/lib/access";
import { createDateFormat, type DateFormat } from "@/lib/format";

type BusinessContext = {
  me: Me;
  business: Business;
  dates: DateFormat;
  /** Hides what a role cannot use. The backend enforces it (LA-13). */
  can: (permission: Permission) => boolean;
  /** Pages a role cannot use are hidden from the menus. */
  canSee: (page: PagePath) => boolean;
  select: (businessId: string) => void;
};

const Context = createContext<BusinessContext | null>(null);

/** The signed-in person and the business they are looking at. */
export function useBusiness() {
  const value = useContext(Context);
  if (!value) throw new Error("useBusiness needs <BusinessProvider> above it.");
  return value;
}

// Which business is open is remembered on this device. It is only a choice of
// what to show: the backend checks access on every call.
const storageKey = "linnium-business";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readChoice() {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

export function selectBusiness(businessId: string) {
  try {
    localStorage.setItem(storageKey, businessId);
  } catch {
    // Storage is off, so the choice cannot be kept.
  }
  listeners.forEach((listener) => listener());
}

export function BusinessProvider({
  loading,
  failed,
  none,
  children,
}: {
  loading: ReactNode;
  failed: (error: Error, retry: () => void) => ReactNode;
  /** They are signed in but belong to no business. */
  none: ReactNode;
  children: ReactNode;
}) {
  const {
    data: me,
    error,
    refetch,
  } = useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) => getMe(signal),
  });
  const choice = useSyncExternalStore(subscribe, readChoice, () => null);

  const value = useMemo(() => {
    const business =
      me?.businesses.find(({ id }) => id === choice) ?? me?.businesses[0];
    if (!me || !business) return null;
    return {
      me,
      business,
      dates: createDateFormat(business.timeZone, me.now),
      can: (permission: Permission) =>
        business.permissions.includes(permission),
      canSee: (page: PagePath) => canSeePage(page, business.permissions),
      select: selectBusiness,
    };
  }, [me, choice]);

  if (value) return <Context value={value}>{children}</Context>;
  if (me) return none;
  return error ? failed(error, () => void refetch()) : loading;
}
