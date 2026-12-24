"use client";

import { allInvoicesPdfUrl, search } from "@linnium/api-client/account";
import { Avatar, cn, Dialog, DialogContent, DialogTitle } from "@linnium/ui";
import { useQuery } from "@tanstack/react-query";
import {
  CornerDownLeft,
  Download,
  FileText,
  SearchIcon,
  UserPlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useDeferredValue,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useBusiness } from "@/components/business-provider";
import { useOpenDialog } from "@/components/dialogs/provider";
import { InvoiceBadge } from "@/components/status";
import { money } from "@/lib/format";
import { keys } from "@/lib/queries";
import { pages } from "./nav";

type Result = {
  id: string;
  icon: ReactNode;
  label: string;
  detail?: string;
  trailing?: ReactNode;
  run: () => void;
};

const iconClass = "size-5 shrink-0 text-text-secondary";
const keyClass =
  "rounded-xs border border-border-strong px-1.5 py-0.5 font-sans text-caption text-text-secondary";

/** Menu / Search */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="large"
        aria-describedby={undefined}
        className="md:top-16 md:max-h-[calc(100dvh-96px)] md:translate-y-0"
      >
        <DialogTitle className="sr-only">Search</DialogTitle>
        <SearchPanel close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SearchPanel({ close }: { close: () => void }) {
  const router = useRouter();
  const openDialog = useOpenDialog();
  const { business, dates, can, canSee } = useBusiness();
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const q = useDeferredValue(text.trim());

  const { data } = useQuery({
    queryKey: [...keys.search(business.id), q],
    queryFn: ({ signal }) => search(business.id, q, signal),
    enabled: q.length > 1,
  });

  const go = (href: string) => () => {
    close();
    router.push(href);
  };
  const act = (action: () => void) => () => {
    close();
    action();
  };
  const matches = (...words: string[]) =>
    words.some((word) => word.toLowerCase().includes(q.toLowerCase()));

  // "inv" also finds the pages that hold invoices, as the design shows.
  const aboutInvoices =
    q.length > 1 &&
    "invoices".startsWith(q.toLowerCase()) &&
    can("billing.view");

  const groups: { label: string; results: Result[] }[] = [
    {
      label: "Pages",
      results: pages.flatMap((page): Result[] => {
        const isBilling = page.href === "/billing";
        const isActivity = page.href === "/activity";
        const special = aboutInvoices && (isBilling || isActivity);
        if (!canSee(page.href)) return [];
        if (!special && !matches(page.label)) return [];
        return [
          {
            id: `page-${page.label}`,
            icon: <page.icon aria-hidden className={iconClass} />,
            label: page.label,
            detail: !special
              ? undefined
              : isBilling
                ? "Invoices section"
                : "Filtered to invoices",
            run: go(
              !special
                ? page.href
                : isBilling
                  ? "/billing#invoices"
                  : "/activity?area=billing",
            ),
          },
        ];
      }),
    },
    {
      label: "Invoices",
      results: (can("billing.view") && q ? (data?.invoices ?? []) : []).map(
        (invoice) => ({
          id: `invoice-${invoice.id}`,
          icon: <FileText aria-hidden className={iconClass} />,
          label: invoice.number,
          detail: `${dates.date(invoice.issuedAt)} · ${money(invoice.amount)}`,
          trailing: <InvoiceBadge status={invoice.status} />,
          run: go(`/billing/invoices/${encodeURIComponent(invoice.id)}`),
        }),
      ),
    },
    {
      label: "People",
      results: (q ? (data?.people ?? []) : []).map((person) => ({
        id: `person-${person.id}`,
        icon: <Avatar name={person.name} size="small" />,
        label: person.name,
        detail: person.email,
        run: go("/team"),
      })),
    },
    {
      label: "Actions",
      results: [
        ...(can("billing.view") && matches("Download all invoices")
          ? [
              {
                id: "action-download",
                icon: <Download aria-hidden className={iconClass} />,
                label: "Download all invoices",
                run: act(() =>
                  window.location.assign(allInvoicesPdfUrl(business.id)),
                ),
              },
            ]
          : []),
        ...(can("team.invite") && matches("Invite teammate")
          ? [
              {
                id: "action-invite",
                icon: <UserPlus aria-hidden className={iconClass} />,
                label: "Invite teammate",
                run: act(() => openDialog({ name: "invite" })),
              },
            ]
          : []),
      ],
    },
  ].filter(({ results }) => results.length > 0);

  const flat = groups.flatMap(({ results }) => results);
  const current = flat[Math.min(active, flat.length - 1)];

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && flat.length) {
      event.preventDefault();
      const from = Math.min(active, flat.length - 1);
      const next = (from + step + flat.length) % flat.length;
      setActive(next);
      document
        .getElementById(`search-${flat[next]?.id}`)
        ?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      current?.run();
    }
  }

  return (
    <>
      <div className="flex shrink-0 items-center gap-2.5 border-b border-border px-4">
        <SearchIcon aria-hidden className={iconClass} />
        <input
          role="combobox"
          aria-label="Search invoices, people, settings"
          aria-expanded={flat.length > 0}
          aria-controls="search-results"
          aria-activedescendant={current && `search-${current.id}`}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Search invoices, people, settings"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-13 min-w-0 flex-1 bg-transparent text-body text-text-primary outline-none placeholder:text-text-tertiary"
        />
        <button type="button" onClick={close} className={keyClass}>
          esc<span className="sr-only">: close search</span>
        </button>
      </div>
      <div
        id="search-results"
        role="listbox"
        aria-label="Search results"
        className="min-h-0 overflow-y-auto pb-1.5"
      >
        {groups.map((group) => (
          <div key={group.label} role="group" aria-label={group.label}>
            <p
              aria-hidden
              className="px-4 pt-3 pb-1.5 text-label text-text-secondary"
            >
              {group.label}
            </p>
            {group.results.map((result) => {
              const selected = result === current;
              return (
                <div
                  key={result.id}
                  id={`search-${result.id}`}
                  role="option"
                  aria-selected={selected}
                  onClick={result.run}
                  onPointerMove={() => setActive(flat.indexOf(result))}
                  className={cn(
                    "flex min-h-9.5 cursor-pointer items-center gap-2.5 px-4 py-1.5",
                    selected && "bg-surface-hover",
                  )}
                >
                  {result.icon}
                  <span className="text-body-small font-medium text-text-primary">
                    {result.label}
                  </span>
                  {result.detail && (
                    <span className="truncate text-caption text-text-secondary">
                      {result.detail}
                    </span>
                  )}
                  <span className="ml-auto flex shrink-0 items-center gap-2">
                    {result.trailing}
                    {selected && !result.trailing && (
                      <kbd aria-hidden className={keyClass}>
                        <CornerDownLeft className="size-3" />
                      </kbd>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p role="status" className="px-4 text-body-small text-text-secondary">
        {flat.length === 0 && (
          // TODO(copy): no "nothing found" text is designed.
          <span className="block py-8 text-center">
            Nothing matches “{text.trim()}”.
          </span>
        )}
      </p>
      <div className="flex shrink-0 items-center gap-4 border-t border-border bg-surface-subtle px-4 py-2.5 text-caption text-text-secondary">
        <span>↑↓ to move</span>
        <span>↵ to open</span>
        <span>esc to close</span>
        <span className="ml-auto">Searches this business only</span>
      </div>
    </>
  );
}
