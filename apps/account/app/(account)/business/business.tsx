"use client";

import { uploadLogo, type BusinessDetails } from "@linnium/api-client/account";
import {
  Badge,
  Button,
  Card,
  KeyValueList,
  KeyValueRow,
  TextButton,
  useToast,
} from "@linnium/ui";
import { FileText } from "lucide-react";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import {
  useOpenDialog,
  type DialogRequest,
} from "@/components/dialogs/provider";
import { Page } from "@/components/page";
import { Async, Facts, RowsSkeleton, Section } from "@/components/section";
import { BusinessTile } from "@/components/shell/business-switcher";
import { appConfig } from "@linnium/config/app-config";
import { logoProblem, readAsDataUrl } from "@/lib/logo";
import { keys, useDetails, useInvoices } from "@/lib/queries";
import { useSaveFailed } from "@/lib/save-failed";
import { addressLine, zoneName } from "@/lib/us";
import { useDesktop } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";

export function BusinessPage() {
  const { business, can } = useBusiness();
  const desktop = useDesktop();
  const query = useDetails();
  return (
    <Page
      title="Business details"
      description={
        desktop
          ? `Who ${business.name} is. Used on invoices, receipts and anywhere Linnium shows your business.`
          : "Used on invoices, receipts and anywhere Linnium shows your business."
      }
      actions={can("billing.view") && <PreviewInvoice />}
      note="Changes to business details are listed in Activity, with who made them."
    >
      <Async
        query={query}
        label="business details"
        loading={
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <RowsSkeleton rows={6} />
            </Card>
            <Card>
              <RowsSkeleton rows={6} />
            </Card>
          </div>
        }
      >
        {(details) => (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              <Profile details={details} />
              <BillingAndTax details={details} />
            </div>
            <Region details={details} />
            {can("account.own") && <Ownership />}
          </>
        )}
      </Async>
    </Page>
  );
}

/** Opens the newest invoice. Shows nothing until there is one. */
function PreviewInvoice() {
  const latest = useInvoices({ limit: 1 }).data?.invoices[0];
  if (!latest) return null;
  return (
    <Button asChild variant="secondary">
      <Link href={`/billing/invoices/${encodeURIComponent(latest.id)}`}>
        <FileText aria-hidden />
        Preview an invoice
      </Link>
    </Button>
  );
}

const missing = (value: string | null) =>
  value ?? <span className="text-text-secondary">Not added</span>;

function useEdit(what: string, request: DialogRequest): ReactNode {
  const { can } = useBusiness();
  const openDialog = useOpenDialog();
  const allowed =
    can("business.manage") ||
    (request.name === "billing-details" && can("billing.manage"));
  return (
    allowed && (
      <TextButton onClick={() => openDialog(request)}>
        Edit<span className="sr-only"> {what}</span>
      </TextButton>
    )
  );
}

function LogoUpload() {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const saveFailed = useSaveFailed();
  const save = useSave({ save: uploadLogo, into: keys.details });
  const upload = (image: string) =>
    save.mutate(image, {
      onError: () => saveFailed("the logo", () => upload(image)),
      onSuccess: () =>
        // TODO(copy): no toast is drawn for this.
        toast({ title: "Logo updated", detail: "Logged in Activity." }),
    });

  async function pick(file: File) {
    const problem = await logoProblem(file);
    if (problem) {
      toast({
        tone: "error",
        title: "Couldn’t use that logo",
        detail: problem,
      });
      return;
    }
    upload(await readAsDataUrl(file));
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/png,image/svg+xml"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Lets the same file be picked again after a problem.
          event.target.value = "";
          if (file) void pick(file);
        }}
      />
      <Button
        size="small"
        variant="secondary"
        disabled={save.isPending}
        onClick={() => input.current?.click()}
      >
        Upload<span className="sr-only"> a logo</span>
      </Button>
    </>
  );
}

function Profile({ details }: { details: BusinessDetails }) {
  const desktop = useDesktop();
  const edit = useEdit("business profile", { name: "profile" });
  return (
    <Section
      title="Business profile"
      action={edit}
      footer={
        desktop &&
        "Members see this name and logo in Repyx emails and receipts."
      }
    >
      <div className="flex items-center gap-3.5 border-b border-border px-3.5 py-3.5 lg:px-5">
        {details.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- a customer upload on the backend's domain
          <img
            src={details.logoUrl}
            alt=""
            className="size-14 rounded-lg object-contain"
          />
        ) : (
          <BusinessTile
            name={details.name}
            className="size-14 rounded-lg text-section-title"
          />
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-body-small font-medium text-text-primary">
            Logo
          </h3>
          <p className="text-caption text-text-secondary">
            {desktop
              ? "Shows on invoices and in each product. PNG or SVG, at least 256px."
              : "PNG or SVG, at least 256px."}
          </p>
        </div>
        {edit && <LogoUpload />}
      </div>
      <KeyValueList>
        <KeyValueRow label="Business name">{details.name}</KeyValueRow>
        <KeyValueRow label="Business type">{details.type}</KeyValueRow>
        <KeyValueRow label="Website">{missing(details.website)}</KeyValueRow>
        <KeyValueRow label="Phone">{missing(details.phone)}</KeyValueRow>
        <KeyValueRow label="Support email">
          {missing(details.supportEmail)}
        </KeyValueRow>
      </KeyValueList>
    </Section>
  );
}

function BillingAndTax({ details: { billing } }: { details: BusinessDetails }) {
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const edit = useEdit("billing and tax", { name: "billing-details" });
  return (
    <Section
      title="Billing and tax"
      action={edit}
      footer={
        desktop
          ? "These appear on every Linnium invoice. Editing here also updates Billing."
          : "Shown on every Linnium invoice. Editing here also updates Billing."
      }
    >
      <KeyValueList>
        <KeyValueRow label="Legal name">{billing.legalName}</KeyValueRow>
        <KeyValueRow label="Billing address">
          {addressLine(billing)}
        </KeyValueRow>
        <KeyValueRow label="Billing contact">{billing.contactName}</KeyValueRow>
        <KeyValueRow label="Invoice email">{billing.invoiceEmail}</KeyValueRow>
        <KeyValueRow
          label="Tax ID"
          action={
            edit &&
            !billing.taxId && (
              <TextButton
                onClick={() =>
                  openDialog({ name: "billing-details", focus: "taxId" })
                }
              >
                {desktop ? "Add tax ID" : "Add"}
              </TextButton>
            )
          }
        >
          {missing(billing.taxId)}
        </KeyValueRow>
      </KeyValueList>
    </Section>
  );
}

function Region({ details: { region } }: { details: BusinessDetails }) {
  const { me } = useBusiness();
  const desktop = useDesktop();
  const edit = useEdit("region and format", { name: "region" });
  const part = (options: Intl.DateTimeFormatOptions, locale = "en-US") =>
    new Intl.DateTimeFormat(locale, {
      timeZone: region.timeZone,
      ...options,
    });
  const offset = part({ timeZoneName: "shortOffset" })
    .formatToParts(new Date(me.now))
    .find(({ type }) => type === "timeZoneName")?.value;
  const monthFirst = region.dateFormat === "month-first";
  const example = part(
    { month: "short", day: "numeric", year: "numeric" },
    monthFirst ? "en-US" : "en-GB",
  ).format(new Date(me.now));
  const currency = new Intl.DisplayNames("en-US", { type: "currency" }).of(
    region.currency,
  );
  const rows: [string, string, string][] = [
    ["Time zone", zoneName(region.timeZone), `${region.city}, ${offset}`],
    [
      "Currency",
      // "US Dollar" in sentence case.
      currency?.replace(/ (\w)/g, (word) => word.toLowerCase()) ??
        region.currency,
      region.currency,
    ],
    ["Date format", example, monthFirst ? "Month first" : "Day first"],
    [
      "Week starts on",
      region.weekStartsOn === "monday" ? "Monday" : "Sunday",
      desktop ? "Used for weekly reports" : "Weekly reports",
    ],
  ];
  return (
    <Section
      title="Region and format"
      action={edit}
      footer={
        desktop &&
        "Products use these by default. Each location can have its own time zone."
      }
    >
      <Facts
        size="small"
        facts={rows.map(([label, value, caption]) => ({
          label,
          value,
          caption,
        }))}
      />
    </Section>
  );
}

function Ownership() {
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const days = appConfig.billing.reopenClosedAccountDays;
  const rowClass =
    "flex flex-1 flex-col gap-3 border-t border-border px-3.5 py-4 first:border-t-0 lg:flex-row lg:items-center lg:gap-5 lg:px-5";
  return (
    <Section
      title="Ownership and account"
      subtitle="Only the owner sees this section. Both actions are logged in Activity."
      mobileSubtitle={null}
      badge={<Badge>Owner only</Badge>}
    >
      <div className={rowClass}>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-body-small font-medium text-text-primary">
            Transfer ownership
          </h3>
          <p className="text-caption text-text-secondary lg:text-body-small">
            {desktop
              ? "Give the owner role to an admin. You become an admin, and they get billing and closing rights."
              : "Give the owner role to an admin. You become an admin."}
          </p>
        </div>
        <Button
          size={desktop ? "small" : "default"}
          variant="secondary"
          onClick={() => openDialog({ name: "transfer" })}
        >
          Transfer ownership
        </Button>
      </div>
      <div className={rowClass}>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-body-small font-medium text-text-primary">
            Close account
          </h3>
          <p className="text-caption text-text-secondary lg:text-body-small">
            Cancels every Linnium product and stops billing.{" "}
            {desktop ? "Your data" : "Data"} is deleted after {days} days, so
            export it first.
          </p>
        </div>
        <Button
          size={desktop ? "small" : "default"}
          variant="secondary"
          className="border-error text-error"
          onClick={() => openDialog({ name: "close-account" })}
        >
          Close account
        </Button>
      </div>
    </Section>
  );
}
