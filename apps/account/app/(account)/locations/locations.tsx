"use client";

import type { Location, Subscription } from "@linnium/api-client/account";
import {
  Badge,
  Button,
  Card,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  RepyxMark,
  Table,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TextButton,
} from "@linnium/ui";
import {
  Box,
  ChevronRight,
  Ellipsis,
  MapPin,
  Plus,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { useBusiness } from "@/components/business-provider";
import { Page } from "@/components/page";
import { Async, RowsSkeleton, Section } from "@/components/section";
import { planCopy } from "@/lib/plan-copy";
import { useLocations, useProducts } from "@/lib/queries";
import { useTodo } from "@/lib/todo";
import { useDesktop } from "@/lib/use-desktop";

export function Locations() {
  const { can } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  const query = useLocations();
  const subscription = useProducts().data?.products[0]?.subscription;
  // Adding a location changes the bill, so it needs the billing permission.
  const manage = can("billing.manage");
  return (
    <Page
      title="Locations"
      description={
        desktop
          ? "Your gyms and studios. Add a location once, then choose which products use it."
          : "Add a location once, then choose which products use it."
      }
      actions={
        manage && (
          <Button onClick={todo("Add location")}>
            <Plus aria-hidden />
            Add location
          </Button>
        )
      }
      note="Adding, editing and archiving locations is listed in Activity, with who did it."
    >
      <Async
        query={query}
        label="locations"
        loading={
          <Card>
            <RowsSkeleton rows={3} />
          </Card>
        }
      >
        {({ locations }) => (
          <Section
            title="Locations"
            mobileTitle="Your locations"
            count={locations.length}
            bare
          >
            {desktop ? (
              locations.length > 0 && (
                <LocationTable locations={locations} manage={manage} />
              )
            ) : (
              <ul className="flex flex-col gap-3">
                {locations.map((location) => (
                  <li key={location.id}>
                    <LocationCard location={location} manage={manage} />
                  </li>
                ))}
              </ul>
            )}
            {manage && <AddRow subscription={subscription} />}
          </Section>
        )}
      </Async>
      <HowItWorks />
    </Page>
  );
}

function Actions({ location }: { location: Location }) {
  const todo = useTodo();
  return (
    <Menu>
      <MenuTrigger asChild>
        <IconButton label={`Actions for ${location.name}`}>
          <Ellipsis aria-hidden />
        </IconButton>
      </MenuTrigger>
      <MenuContent>
        <MenuItem onSelect={todo("Edit location")}>Edit</MenuItem>
        {!location.isMain && (
          <MenuItem onSelect={todo("Make main location")}>
            Make main location
          </MenuItem>
        )}
        <MenuItem onSelect={todo("Choose products")}>Choose products</MenuItem>
        {!location.isMain && (
          <MenuItem tone="danger" onSelect={todo("Archive location")}>
            Archive
          </MenuItem>
        )}
      </MenuContent>
    </Menu>
  );
}

function Status({ location }: { location: Location }) {
  return location.status === "active" ? (
    <Badge tone="success">Active</Badge>
  ) : (
    <Badge>Archived</Badge>
  );
}

const main = (
  <Badge tone="info" dot={false}>
    Main
  </Badge>
);

function LocationTable({
  locations,
  manage,
}: {
  locations: Location[];
  manage: boolean;
}) {
  return (
    <Table>
      <TableHeader>
        <tr>
          <TableHead>Location</TableHead>
          <TableHead className="w-75">Address</TableHead>
          <TableHead className="w-37.5">Phone</TableHead>
          <TableHead className="w-35">Products</TableHead>
          <TableHead className="w-25">Status</TableHead>
          <TableHead className="w-10">
            <span className="sr-only">Actions</span>
          </TableHead>
        </tr>
      </TableHeader>
      <tbody>
        {locations.map((location) => (
          <TableRow key={location.id}>
            <TableCell>
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center text-text-secondary">
                  <MapPin aria-hidden className="size-5" />
                </span>
                <div>
                  <p className="flex items-center gap-2 font-medium">
                    {location.name}
                    {location.isMain && main}
                  </p>
                  <p className="text-caption text-text-secondary">
                    {location.timeZoneName}
                  </p>
                </div>
              </div>
            </TableCell>
            <TableCell>
              {location.street}
              <span className="block text-caption text-text-secondary">
                {location.city}, {location.state} {location.postalCode}
              </span>
            </TableCell>
            <TableCell className="text-text-secondary">
              {location.phone ?? "Not added"}
            </TableCell>
            <TableCell>
              {location.products.includes("repyx") ? (
                <span className="flex items-center gap-2">
                  <RepyxMark size={20} />
                  Repyx
                </span>
              ) : (
                <span className="text-text-secondary">None yet</span>
              )}
            </TableCell>
            <TableCell>
              <Status location={location} />
            </TableCell>
            <TableCell className="py-1.5">
              {manage && <Actions location={location} />}
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

function LocationCard({
  location,
  manage,
}: {
  location: Location;
  manage: boolean;
}) {
  return (
    <Card aria-label={location.name}>
      <div className="flex items-center gap-3 border-b border-border py-2 pr-1.5 pl-3.5">
        <MapPin aria-hidden className="size-5 shrink-0 text-text-secondary" />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-2 text-body font-medium text-text-primary">
            {location.name}
            {location.isMain && main}
          </h3>
          <p className="text-caption text-text-secondary">
            {location.timeZoneName}
          </p>
        </div>
        {manage && <Actions location={location} />}
      </div>
      <dl className="divide-y divide-border text-body-small">
        <div className="grid grid-cols-2 items-center gap-3 px-3.5 py-3">
          <dt className="text-text-secondary">Address</dt>
          <dd className="text-text-primary">
            {location.street}, {location.city}, {location.state}{" "}
            {location.postalCode}
          </dd>
        </div>
        <div className="grid grid-cols-2 items-center gap-3 px-3.5 py-3">
          <dt className="text-text-secondary">Phone</dt>
          <dd className="text-text-primary">{location.phone ?? "Not added"}</dd>
        </div>
      </dl>
      <div className="flex items-center gap-2 border-t border-border bg-surface-subtle px-3.5 py-2.5 text-caption text-text-secondary">
        {location.products.includes("repyx") && (
          <>
            <RepyxMark size={20} />
            Used in Repyx
          </>
        )}
        <span className="ml-auto">
          <Status location={location} />
        </span>
      </div>
    </Card>
  );
}

function AddRow({ subscription }: { subscription?: Subscription }) {
  const desktop = useDesktop();
  const todo = useTodo();
  const plus = (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-dashed border-border-strong text-text-secondary">
      <Plus aria-hidden className="size-5" />
    </span>
  );
  const words = (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="text-body-small font-medium text-text-primary">
        Add a location
      </span>
      <span className="text-caption text-text-secondary">
        {subscription &&
          (desktop
            ? planCopy.addLocationLong(subscription)
            : planCopy.addLocation(subscription))}
      </span>
    </span>
  );
  if (!desktop) {
    return (
      <button
        type="button"
        onClick={todo("Add location")}
        className="flex items-center gap-3 rounded-lg border border-dashed border-border-strong px-3.5 py-3 text-left"
      >
        {plus}
        {words}
        <ChevronRight
          aria-hidden
          className="size-5 shrink-0 text-text-secondary"
        />
      </button>
    );
  }
  return (
    <div className="flex items-center gap-3 border-t border-border px-5 py-3">
      {plus}
      {words}
      <TextButton onClick={todo("Add location")}>Add location</TextButton>
    </div>
  );
}

function HowItWorks() {
  const desktop = useDesktop();
  const steps: [LucideIcon, string, string][] = [
    [
      MapPin,
      "Add it once",
      "Name, address, phone and time zone live here, for every product.",
    ],
    [
      Box,
      "Pick products",
      desktop
        ? "Choose which Linnium products use the location. Repyx counts it toward your plan."
        : "Choose which products use it. Repyx counts it toward your plan.",
    ],
    [
      SlidersHorizontal,
      "Set it up in the product",
      "Hours, classes, rooms and staff schedules are set inside each product.",
    ],
  ];
  return (
    <Section title="How locations work">
      <ol className="grid lg:grid-cols-3">
        {steps.map(([Icon, title, body]) => (
          <li
            key={title}
            className="flex gap-3 border-border px-3.5 py-3.5 not-first:border-t lg:flex-col lg:px-5 lg:py-4 lg:not-first:border-t-0 lg:not-first:border-l"
          >
            <Icon
              aria-hidden
              className="size-5 shrink-0 text-text-secondary lg:m-1.5"
            />
            <div className="flex flex-col gap-1">
              <h3 className="text-body-small font-medium text-text-primary">
                {title}
              </h3>
              <p className="text-caption text-text-secondary lg:text-body-small">
                {body}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
