"use client";

import { cn, initialsOf, PopoverClose, PopoverContent } from "@linnium/ui";
import { Check, Plus, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useBusiness } from "@/components/business-provider";
import { plural } from "@/lib/format";
import { useTodo } from "@/lib/todo";
import { MenuRow } from "./menu-row";

export const describeBusiness = (business: {
  roleName: string;
  locationCount: number;
}) => `${business.roleName} · ${plural(business.locationCount, "location")}`;

export function BusinessTile({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-sm bg-navy text-caption text-text-on-dark",
        className,
      )}
    >
      {initialsOf(name.replace(/\W+$/, ""))}
    </span>
  );
}

/** Menu / Business switcher. Opens from the sidebar and the mobile org bar. */
export function BusinessSwitcherContent({
  align = "start",
}: {
  align?: "start" | "center";
}) {
  const { me, business, select } = useBusiness();
  const todo = useTodo();
  return (
    <PopoverContent label="Your businesses" align={align} className="w-75">
      <div className="overflow-y-auto">
        <p className="px-3.5 pt-2.5 pb-1.5 text-label text-text-secondary">
          Your businesses
        </p>
        <ul>
          {me.businesses.map((item) => {
            const current = item.id === business.id;
            return (
              <li key={item.id}>
                <PopoverClose asChild>
                  <button
                    type="button"
                    aria-current={current || undefined}
                    onClick={() => select(item.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 px-3.5 py-2 text-left field-focus hover:bg-surface-hover",
                      current && "bg-surface-hover",
                    )}
                  >
                    <BusinessTile
                      name={item.name}
                      className={cn(
                        !current && "bg-surface-subtle text-text-primary",
                      )}
                    />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-body-small font-medium text-text-primary">
                        {item.name}
                      </span>
                      <span className="text-caption text-text-secondary">
                        {describeBusiness(item)}
                      </span>
                    </span>
                    {current && (
                      <Check aria-hidden className="size-5 text-navy" />
                    )}
                  </button>
                </PopoverClose>
              </li>
            );
          })}
        </ul>
        <div className="border-t border-border py-1.5">
          <PopoverClose asChild>
            <MenuRow
              icon={Plus}
              onClick={todo("Add a business", "needs a design")}
            >
              Add a business
            </MenuRow>
          </PopoverClose>
          <PopoverClose asChild>
            <MenuRow icon={SlidersHorizontal} asChild>
              <Link href="/business">Business details</Link>
            </MenuRow>
          </PopoverClose>
        </div>
      </div>
    </PopoverContent>
  );
}
