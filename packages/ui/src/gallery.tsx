"use client";

// Every shared component in every state, to compare against Figma. Shown at
// /dev/ui in development only.

import { ChevronRight, Ellipsis, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  ChipGroup,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
  EmptyState,
  ErrorState,
  Field,
  IconButton,
  Input,
  KeyValueList,
  KeyValueRow,
  Loading,
  Logo,
  Note,
  RepyxMark,
  Search,
  Select,
  SheetContent,
  Skeleton,
  StatTile,
  Switch,
  Table,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TextButton,
  ToastProvider,
  Tooltip,
  useToast,
} from "./index";

const roles = [
  { value: "all", label: "All roles" },
  { value: "admin", label: "Admin" },
  { value: "billing", label: "Billing" },
];

const filters = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "due", label: "Due" },
] as const;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-section-title">{title}</h2>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </section>
  );
}

function Toasts() {
  const toast = useToast();
  const detail = "Visa ending in 1881 is now the default for all products.";
  return (["success", "error", "info"] as const).map((tone) => (
    <Button
      key={tone}
      variant="secondary"
      onClick={() =>
        toast({
          tone,
          title: "Card updated",
          detail,
          action: {
            label: "View",
            altText: "Open Billing to see your card",
            onClick: () => {},
          },
        })
      }
    >
      Show {tone} toast
    </Button>
  ));
}

function DemoDialog({
  name,
  danger,
  mobile,
}: {
  name: string;
  danger?: boolean;
  mobile?: "fullscreen" | "sheet";
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">{name}</Button>
      </DialogTrigger>
      <DialogContent mobile={mobile}>
        <DialogHeader
          title="Dialog title"
          description="One or two sentences on what this does."
          leading={danger ? "error" : undefined}
        />
        <DialogBody>
          <Field label="Gym name" helper="Shown on invoices and emails">
            <Input defaultValue="Peak Climbing Co." />
          </Field>
        </DialogBody>
        <DialogFooter hint="Changes are logged in Activity.">
          <DialogClose asChild>
            <Button variant={danger ? "secondary" : "ghost"}>Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant={danger ? "danger" : "primary"}>
              {danger ? "Remove" : "Save"}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DemoSheet({ side }: { side: "bottom" | "right" }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">Sheet, {side}</Button>
      </DialogTrigger>
      <SheetContent side={side}>
        <DialogHeader
          title="Taylor Lee"
          description="taylor@northsidefit.com"
        />
        <DialogBody>
          <Note>Short supporting note.</Note>
        </DialogBody>
      </SheetContent>
    </Dialog>
  );
}

export function Gallery() {
  const [filter, setFilter] =
    useState<(typeof filters)[number]["value"]>("all");
  return (
    <ToastProvider>
      <main className="mx-auto flex max-w-300 flex-col gap-10 p-4 lg:p-8">
        <h1 className="text-page-title">Shared components</h1>

        <Group title="Buttons">
          {(["primary", "secondary", "ghost", "danger"] as const).map(
            (variant) => (
              <div key={variant} className="flex flex-wrap items-center gap-4">
                <Button variant={variant}>Save changes</Button>
                <Button variant={variant}>
                  <Plus aria-hidden />
                  With icon
                </Button>
                <Button variant={variant} size="small">
                  Small
                </Button>
                <Button variant={variant} disabled>
                  Disabled
                </Button>
              </div>
            ),
          )}
          <TextButton>
            View all <ChevronRight aria-hidden />
          </TextButton>
          <IconButton label="More actions for Peak Climbing Co.">
            <Ellipsis aria-hidden />
          </IconButton>
        </Group>

        <Group title="Badges">
          {(
            ["neutral", "success", "warning", "error", "info", "teal"] as const
          ).map((tone) => (
            <Badge key={tone} tone={tone}>
              Status
            </Badge>
          ))}
        </Group>

        <Group title="Avatars and marks">
          <Avatar name="Jamie Parker" size="small" />
          <Avatar name="Jamie Parker" />
          <Avatar name="Jamie Parker" size="large" />
          <RepyxMark />
          <RepyxMark size={28} />
          <Logo variant="linnium-on-light" />
          <span className="flex gap-4 rounded-md bg-nav-bg p-4">
            <Logo variant="linnium-on-dark" />
            <Logo variant="holding-icon-on-dark" />
          </span>
        </Group>

        <Group title="Fields">
          <Field
            className="w-60"
            label="Gym name"
            helper="Shown on invoices and emails"
          >
            <Input defaultValue="Peak Climbing Co." />
          </Field>
          <Field className="w-60" label="Gym name" error="Enter the gym's name">
            <Input placeholder="Gym name" />
          </Field>
          <Field
            className="w-60"
            label="Gym name"
            helper="Locked while the account is past due"
          >
            <Input disabled defaultValue="Peak Climbing Co." />
          </Field>
          <Field className="w-60" label="Account role">
            <Select options={roles} defaultValue="admin" />
          </Field>
          <Select
            size="compact"
            label="Role"
            options={roles}
            defaultValue="all"
          />
          <Search label="Search people" />
        </Group>

        <Group title="Checkbox, switch and chips">
          <Checkbox aria-label="Off" />
          <Checkbox aria-label="On" defaultChecked />
          <Checkbox aria-label="Off, disabled" disabled />
          <Checkbox aria-label="On, disabled" defaultChecked disabled />
          <Switch aria-label="Off" />
          <Switch aria-label="On" defaultChecked />
          <Switch aria-label="Off, disabled" disabled />
          <Switch aria-label="On, disabled" defaultChecked disabled />
          <ChipGroup
            label="Filter invoices"
            options={filters}
            value={filter}
            onValueChange={setFilter}
          />
        </Group>

        <Group title="Tooltip, toasts, dialogs and sheets">
          <Tooltip text="Only the owner can change this">
            <Button variant="secondary">Hover or focus</Button>
          </Tooltip>
          <Toasts />
          <DemoDialog name="Dialog" />
          <DemoDialog name="Confirm" danger mobile="sheet" />
          <DemoSheet side="bottom" />
          <DemoSheet side="right" />
        </Group>

        <section aria-label="Alerts and notes" className="flex flex-col gap-4">
          <h2 className="text-section-title">Alerts and notes</h2>
          {(["warning", "error", "info"] as const).map((tone) => (
            <Alert
              key={tone}
              tone={tone}
              title="Alert title"
              actions={
                <>
                  <Button variant="secondary">Secondary</Button>
                  <Button>Primary</Button>
                </>
              }
            >
              What happened, what it means and what to do next.
            </Alert>
          ))}
          {(["neutral", "info", "success"] as const).map((tone) => (
            <Note key={tone} tone={tone}>
              Short supporting note.
            </Note>
          ))}
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card aria-labelledby="demo-kv">
            <CardHeader
              titleId="demo-kv"
              title="Card title"
              count={4}
              subtitle="Optional one-line explanation."
              action={<TextButton>Edit</TextButton>}
            />
            <KeyValueList>
              <KeyValueRow label="Label">Value</KeyValueRow>
              <KeyValueRow label="Label" action={<TextButton>Add</TextButton>}>
                Value
              </KeyValueRow>
            </KeyValueList>
          </Card>
          <Card aria-label="Loading example">
            <Loading label="Loading" className="flex flex-col gap-4 p-5">
              <Skeleton />
              <Skeleton className="h-6 w-60" />
              <Skeleton className="w-full" />
            </Loading>
          </Card>
          <Card aria-label="Empty example">
            <EmptyState
              title="Nothing here yet"
              actions={
                <>
                  <Button size="small">Primary action</Button>
                  <Button size="small" variant="ghost">
                    Secondary action
                  </Button>
                </>
              }
            >
              Short explanation of what will show up here and when.
            </EmptyState>
          </Card>
          <Card aria-label="Error example">
            <ErrorState
              requestId="req_8f2k1xQ"
              actions={
                <Button size="small" variant="secondary">
                  Try again
                </Button>
              }
            />
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <StatTile label="Label" value="0" meta="Meta" trend="up" />
          <StatTile label="Label" value="0" meta="Meta" trend="down" />
          <StatTile label="Label" value="0" meta="Meta" />
        </div>

        <Card aria-label="Table example">
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Client</TableHead>
                <TableHead className="text-right">Product</TableHead>
              </tr>
            </TableHeader>
            <tbody>
              <TableRow clickable>
                <TableCell className="font-medium">
                  <a className="row-target" href="#row">
                    Peak Climbing Co.
                  </a>
                </TableCell>
                <TableCell className="text-right text-text-secondary">
                  Repyx · Trial
                </TableCell>
              </TableRow>
              <TableRow selected>
                <TableCell className="font-medium">Selected</TableCell>
                <TableCell className="text-right text-text-secondary">
                  Repyx · Trial
                </TableCell>
              </TableRow>
            </tbody>
          </Table>
        </Card>
      </main>
    </ToastProvider>
  );
}
