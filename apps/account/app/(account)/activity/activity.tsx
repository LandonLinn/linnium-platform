"use client";

import {
  activityAreas,
  activityCsvUrl,
  activityProducts,
  type ActivityEvent,
  type ActivityQuery,
} from "@linnium/api-client/account";
import {
  Badge,
  Button,
  Card,
  cn,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
  Field,
  KeyValueList,
  KeyValueRow,
  RepyxMark,
  Search,
  Select,
  SheetContent,
  TextButton,
  useToast,
} from "@linnium/ui";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Download,
  History,
  ListFilter,
  X,
} from "lucide-react";
import { useDeferredValue, useId, useState, type ReactNode } from "react";
import {
  activityProductNames,
  ActivityText,
  ActorMark,
  areaNames,
} from "@/components/activity-text";
import { useBusiness } from "@/components/business-provider";
import { Page } from "@/components/page";
import { Async, RowsSkeleton } from "@/components/section";
import { appConfig } from "@linnium/config/app-config";
import { plural } from "@/lib/format";
import { useActivity } from "@/lib/queries";
import { useDesktop } from "@/lib/use-desktop";

const pageSize = 9;
const all = "all-options";

type Filters = {
  area: string;
  person: string;
  product: string;
  days: string;
};

const areaOptions = [
  { value: all, label: "All areas" },
  ...activityAreas.map((area) => ({ value: area, label: areaNames[area] })),
];
const productOptions = [
  { value: all, label: "All products" },
  ...activityProducts
    .filter((product) => product !== "all")
    .map((value) => ({ value, label: activityProductNames[value] })),
];
// TODO: the choices besides "Last 30 days" are placeholders.
const dayOptions = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: all, label: `Last ${plural(appConfig.activityLogYears, "year")}` },
];
const defaults: Filters = { area: all, person: all, product: all, days: "30" };

const labelOf = (options: { value: string; label: string }[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value;
const picked = (value: string) => (value === all ? undefined : value);

export function Activity({ initialArea }: { initialArea?: string }) {
  const { business } = useBusiness();
  const desktop = useDesktop();
  const [text, setText] = useState("");
  const [filters, setFilters] = useState<Filters>({
    ...defaults,
    area: initialArea ?? all,
  });
  const q = useDeferredValue(text.trim());
  const activeQuery: ActivityQuery = {
    q,
    area: picked(filters.area),
    person: picked(filters.person),
    product: picked(filters.product),
    days: picked(filters.days),
  };
  const query = useActivity({ ...activeQuery, limit: pageSize });
  const first = query.data?.pages[0];
  const total = first?.total;
  const personOptions = [
    { value: all, label: "Anyone" },
    ...(first?.people ?? []).map(({ email, name }) => ({
      value: email,
      label: name,
    })),
  ];
  const options = {
    area: areaOptions,
    person: personOptions,
    product: productOptions,
    days: dayOptions,
  };
  const change = (name: keyof Filters) => (value: string) =>
    setFilters((current) => ({ ...current, [name]: value }));

  const search = (
    <Search
      label={desktop ? "Search events, people, invoices" : "Search activity"}
      value={text}
      onChange={(event) => setText(event.target.value)}
      className="max-lg:flex-1 lg:w-75"
    />
  );
  const count = (
    <p role="status" className="text-body-small text-text-secondary">
      {total !== undefined && plural(total, "event")}
    </p>
  );
  const years = plural(appConfig.activityLogYears, "year");
  const range =
    filters.days === all
      ? `the last ${years}`
      : labelOf(dayOptions, filters.days).replace("Last", "the last");

  const list = (
    <Async
      query={query}
      label="activity"
      loading={
        desktop ? (
          <RowsSkeleton rows={9} avatar />
        ) : (
          <Card>
            <RowsSkeleton rows={6} avatar />
          </Card>
        )
      }
    >
      {({ pages }) => {
        const events = pages.flatMap((page) => page.events);
        if (events.length === 0) {
          return (
            <div className="flex flex-col items-center gap-2 px-5 py-12 text-center text-body-small text-text-secondary">
              <History aria-hidden className="size-5" />
              {/* TODO(copy): no empty text is designed for this page. */}
              <p>No activity matches these filters.</p>
            </div>
          );
        }
        return (
          <div
            aria-busy={query.isPlaceholderData}
            className={cn(
              "flex flex-col max-lg:gap-4",
              query.isPlaceholderData && "opacity-45",
            )}
          >
            <Days events={events} />
            {desktop ? (
              <div className="flex items-center justify-between border-t border-border px-5 py-3 text-body-small text-text-secondary">
                <p>
                  Showing {events.length} of {plural(total ?? 0, "event")} from{" "}
                  {range}
                </p>
                <LoadMore query={query} />
              </div>
            ) : (
              <LoadMore query={query} />
            )}
          </div>
        );
      }}
    </Async>
  );

  return (
    <Page
      title="Activity"
      description={
        desktop
          ? "Every change to billing, people and security across your Linnium products, with who made it and when."
          : "Every change to billing, people and security, with who made it and when."
      }
      actions={
        desktop && (
          <Button asChild variant="secondary">
            <a href={activityCsvUrl(business.id, activeQuery)} download>
              <Download aria-hidden />
              Export CSV
            </a>
          </Button>
        )
      }
      note={`Activity is kept for ${years} and can’t be edited or deleted. ${
        desktop
          ? "Export it any time as CSV."
          : "Export it from desktop as CSV."
      }`}
    >
      {desktop ? (
        <Card aria-label="Activity log">
          <div className="flex flex-wrap items-center gap-2.5 border-b border-border px-5 py-3">
            {search}
            <Select
              size="compact"
              label="Area"
              value={filters.area}
              onValueChange={change("area")}
              options={options.area}
            />
            <Select
              size="compact"
              label="Person"
              value={filters.person}
              onValueChange={change("person")}
              options={options.person}
            />
            <Select
              size="compact"
              label="Product"
              value={filters.product}
              onValueChange={change("product")}
              options={options.product}
            />
            <Select
              size="compact"
              label="Date range"
              icon={<Calendar aria-hidden className="size-5" />}
              value={filters.days}
              onValueChange={change("days")}
              options={options.days}
            />
            <div className="ml-auto">{count}</div>
          </div>
          {list}
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              {search}
              <FilterSheet
                filters={filters}
                options={options}
                onApply={setFilters}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(Object.keys(filters) as (keyof Filters)[])
                .filter((name) => filters[name] !== all)
                .map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => change(name)(all)}
                    className="relative inline-flex items-center gap-1 rounded-full border border-border-strong bg-surface-subtle py-1 pr-2 pl-2.5 text-caption font-medium text-text-primary before:absolute before:-inset-x-1 before:-inset-y-2.5"
                  >
                    <span className="sr-only">Remove filter: </span>
                    {labelOf(options[name], filters[name])}
                    <X aria-hidden className="size-4 text-text-secondary" />
                  </button>
                ))}
              <div className="ml-auto">{count}</div>
            </div>
          </div>
          {list}
        </>
      )}
    </Page>
  );
}

function LoadMore({ query }: { query: ReturnType<typeof useActivity> }) {
  const desktop = useDesktop();
  if (!query.hasNextPage) return null;
  return (
    <Button
      size={desktop ? "small" : "default"}
      variant="secondary"
      disabled={query.isFetchingNextPage}
      onClick={() => void query.fetchNextPage()}
      className="max-lg:w-full"
    >
      {query.isFetchNextPageError ? "Try again" : "Load more"}
    </Button>
  );
}

function FilterSheet({
  filters,
  options,
  onApply,
}: {
  filters: Filters;
  options: Record<keyof Filters, { value: string; label: string }[]>;
  onApply: (filters: Filters) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const count = Object.values(filters).filter((value) => value !== all).length;
  const names: Record<keyof Filters, string> = {
    area: "Area",
    person: "Person",
    product: "Product",
    days: "Date range",
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setDraft(filters);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary">
          <ListFilter aria-hidden />
          Filters
          {count > 0 && (
            <span className="flex min-w-5 items-center justify-center rounded-full bg-navy px-1.5 text-caption text-text-on-dark">
              {count}
              <span className="sr-only"> on</span>
            </span>
          )}
        </Button>
      </DialogTrigger>
      <SheetContent aria-describedby={undefined}>
        <DialogHeader title="Filters" />
        <DialogBody>
          {(Object.keys(names) as (keyof Filters)[]).map((name) => (
            <Field key={name} label={names[name]}>
              <Select
                value={draft[name]}
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, [name]: value }))
                }
                options={options[name]}
              />
            </Field>
          ))}
        </DialogBody>
        <DialogFooter>
          {/* TODO(copy): the filter sheet's buttons are not designed. */}
          <Button variant="secondary" onClick={() => setDraft(defaults)}>
            Reset
          </Button>
          <Button
            onClick={() => {
              onApply(draft);
              setOpen(false);
            }}
          >
            Show events
          </Button>
        </DialogFooter>
      </SheetContent>
    </Dialog>
  );
}

function Days({ events }: { events: ActivityEvent[] }) {
  const { dates } = useBusiness();
  const desktop = useDesktop();
  const days = new Map<string, ActivityEvent[]>();
  for (const event of events) {
    const key = dates.dayKey(event.at);
    days.set(key, [...(days.get(key) ?? []), event]);
  }
  return [...days].map(([key, items]) => {
    const at = items[0]!.at;
    const relative = dates.relativeDay(at);
    const date = desktop ? dates.date(at) : dates.shortDate(at);
    const title = relative ? `${relative} \u00a0·\u00a0 ${date}` : date;
    const list = (
      <ul>
        {items.map((event) => (
          <li
            key={event.id}
            className="border-t border-border first:border-t-0"
          >
            {desktop ? <EventRow event={event} /> : <EventCard event={event} />}
          </li>
        ))}
      </ul>
    );
    return desktop ? (
      <section key={key} className="border-border not-first:border-t">
        <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-5 py-2 text-caption text-text-secondary">
          <h2 className="font-medium">{title}</h2>
          <p>{plural(items.length, "event")}</p>
        </div>
        {list}
      </section>
    ) : (
      <section key={key} className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-text-secondary">
          <h2 className="text-label">{title}</h2>
          <p className="text-caption">{plural(items.length, "event")}</p>
        </div>
        <Card>{list}</Card>
      </section>
    );
  });
}

function ProductName({ product }: { product: ActivityEvent["product"] }) {
  return (
    <span className="flex items-center gap-1.5">
      {product === "repyx" && <RepyxMark size={20} />}
      {activityProductNames[product]}
    </span>
  );
}

function EventRow({ event }: { event: ActivityEvent }) {
  const { dates } = useBusiness();
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  return (
    <div className={cn(open && "bg-surface-page")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? detailsId : undefined}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 px-5 py-3 text-left text-body-small text-text-secondary field-focus hover:bg-surface-hover"
      >
        <time dateTime={event.at} className="w-18 shrink-0">
          {dates.time(event.at)}
        </time>
        <span className="flex w-42 shrink-0 items-center gap-2 font-medium text-text-primary">
          <ActorMark actor={event.actor} />
          <span className="truncate">{event.actor.name}</span>
        </span>
        <span className="block min-w-0 flex-1 first-letter:uppercase">
          <ActivityText text={event.text} />
        </span>
        <span className="w-24 shrink-0">
          <Badge>{areaNames[event.area]}</Badge>
        </span>
        <span className="w-37 shrink-0 max-xl:hidden">
          <ProductName product={event.product} />
        </span>
        <ChevronDown
          aria-hidden
          className={cn("size-5 shrink-0", !open && "-rotate-90")}
        />
      </button>
      {open && (
        <div id={detailsId} className="pr-16 pb-3.5 pl-75">
          <div className="overflow-hidden rounded-md border border-border bg-surface-card">
            <EventDetails event={event} />
          </div>
        </div>
      )}
    </div>
  );
}

function EventCard({ event }: { event: ActivityEvent }) {
  const { dates } = useBusiness();
  return (
    <Dialog>
      <DialogTrigger className="flex w-full items-start gap-3 px-3.5 py-3 text-left field-focus">
        <ActorMark actor={event.actor} />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-body-small break-words text-text-secondary">
            <strong className="font-medium text-text-primary">
              {event.actor.name}
            </strong>{" "}
            <ActivityText text={event.text} />
          </span>
          <span className="flex flex-wrap items-center gap-2 text-caption text-text-secondary">
            <time dateTime={event.at}>{dates.time(event.at)}</time>
            <Badge>{areaNames[event.area]}</Badge>
            <ProductName product={event.product} />
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className="size-5 shrink-0 text-text-secondary"
        />
      </DialogTrigger>
      <SheetContent aria-describedby={undefined}>
        {/* TODO(copy): this sheet's title is not designed. */}
        <DialogHeader title="Event details" />
        <DialogBody className="gap-0 px-0 pb-6">
          <EventDetails event={event} />
        </DialogBody>
      </SheetContent>
    </Dialog>
  );
}

function EventDetails({ event }: { event: ActivityEvent }) {
  const { dates } = useBusiness();
  const toast = useToast();
  const rows: [string, ReactNode][] = [];
  if (event.change) {
    rows.push([
      "Change",
      <>
        <s className="text-text-secondary">
          <span className="sr-only">From </span>
          {event.change.from}
        </s>{" "}
        <ChevronRight
          aria-hidden
          className="inline size-4 text-text-secondary"
        />{" "}
        <span className="sr-only">to </span>
        <span className="font-medium">{event.change.to}</span>
      </>,
    ]);
  }
  rows.push([
    "By",
    event.actor.roleName
      ? `${event.actor.name} \u00a0·\u00a0 ${event.actor.roleName}`
      : event.actor.name,
  ]);
  rows.push([
    "When",
    `${dates.date(event.at)} at ${dates.preciseTime(event.at)} ${dates.zone}`,
  ]);
  if (event.device) {
    rows.push([
      "From",
      [event.device, event.location].filter(Boolean).join(" \u00a0·\u00a0 "),
    ]);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(event.id);
      // TODO(copy): the copied message is not designed.
      toast({ tone: "success", title: "Event ID copied" });
    } catch {
      toast({ tone: "error", title: "Couldn’t copy the event ID" });
    }
  }
  rows.push([
    "Event ID",
    <span key="id" className="flex items-center gap-2">
      <span className="font-mono text-mono">{event.id}</span>
      <TextButton onClick={() => void copy()}>
        Copy<span className="sr-only"> event ID</span>
      </TextButton>
    </span>,
  ]);
  return (
    <KeyValueList className="lg:py-2 lg:[--label-width:--spacing(28)]">
      {rows.map(([label, value]) => (
        <KeyValueRow
          key={label}
          label={label}
          className="lg:border-t-0 lg:px-4 lg:py-1"
        >
          {value}
        </KeyValueRow>
      ))}
    </KeyValueList>
  );
}
