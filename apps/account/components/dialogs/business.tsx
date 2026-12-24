"use client";

import {
  closeAccount,
  requestOwnershipTransfer,
  updateBusiness,
  type BusinessChanges,
  type BusinessDetails,
} from "@linnium/api-client/account";
import { appConfig } from "@linnium/config/app-config";
import { Field, Input, Note, Select, TextButton, useToast } from "@linnium/ui";
import { ArrowRight, Building2, Download } from "lucide-react";
import { useState } from "react";
import { useBusiness } from "@/components/business-provider";
import { ExternalLink } from "@/components/external";
import { useSignOut } from "@/components/shell/sign-out";
import { money, plural } from "@/lib/format";
import { links } from "@/lib/links";
import { keys, useBilling, useDetails, useTeam } from "@/lib/queries";
import { stateOptions, zoneOptions } from "@/lib/us";
import { useCenteredDialogs } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";
import { Breakdown, ConfirmDialog, FormDialog } from "./form-dialog";
import { focusFirstError, readText } from "./form-values";

type Close = { close: () => void };

// TODO(copy): the three edit dialogs below are not drawn. Their labels come
// from the cards they edit.
const hint = "Changes are logged in Activity.";
const isEmail = (value: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

function useSaveDetails(what: string, close: () => void) {
  const toast = useToast();
  return useSave({
    save: (id, changes: BusinessChanges) => updateBusiness(id, changes),
    into: keys.details,
    onSaved: () => {
      close();
      toast({ title: `${what} saved`, detail: "Logged in Activity." });
    },
  });
}

export function ProfileDialog({ close }: Close) {
  const details = useDetails().data;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSaveDetails("Business profile", close);
  if (!details) return null;

  function submit(form: HTMLFormElement) {
    const text = readText(form);
    const supportEmail = text("supportEmail");
    const next: Record<string, string> = {};
    if (!text("name")) next.name = "Enter the business name.";
    if (!text("type")) next.type = "Enter the business type.";
    if (supportEmail && !isEmail(supportEmail)) {
      next.supportEmail = "Check the email address.";
    }
    setErrors(next);
    if (focusFirstError(form, next)) return;
    save.mutate({
      name: text("name"),
      type: text("type"),
      website: text("website").replace(/^https?:\/\//, "") || null,
      phone: text("phone") || null,
      supportEmail: supportEmail || null,
    });
  }
  return (
    <FormDialog
      title="Edit business profile"
      mobileTitle="Business profile"
      description="Members see this name and logo in Repyx emails and receipts."
      what="the business profile"
      error={save.error}
      pending={save.isPending}
      onSubmit={(event) => submit(event.currentTarget)}
      submit="Save changes"
      hint={hint}
    >
      <Field label="Business name" error={errors.name}>
        <Input name="name" maxLength={80} defaultValue={details.name} />
      </Field>
      <Field label="Business type" error={errors.type}>
        <Input name="type" maxLength={40} defaultValue={details.type} />
      </Field>
      <Field label="Website">
        <Input
          name="website"
          inputMode="url"
          autoCapitalize="none"
          defaultValue={details.website ?? ""}
        />
      </Field>
      <div className="grid gap-4 md:grid-cols-2 md:gap-3">
        <Field label="Phone">
          <Input name="phone" type="tel" defaultValue={details.phone ?? ""} />
        </Field>
        <Field label="Support email" error={errors.supportEmail}>
          <Input
            name="supportEmail"
            type="email"
            defaultValue={details.supportEmail ?? ""}
          />
        </Field>
      </div>
    </FormDialog>
  );
}

export function BillingDetailsDialog({
  focus,
  close,
}: Close & { focus?: "taxId" }) {
  const billing = useDetails().data?.billing;
  const centered = useCenteredDialogs();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pickedState, setState] = useState<string>();
  const save = useSaveDetails("Billing details", close);
  if (!billing) return null;
  const state = pickedState ?? billing.state;

  function submit(form: HTMLFormElement) {
    const text = readText(form);
    const next: Record<string, string> = {};
    if (!text("legalName")) next.legalName = "Enter the legal name.";
    if (!text("street")) next.street = "Enter the street address.";
    if (!text("city")) next.city = "Enter the city.";
    if (!/^\d{5}(-\d{4})?$/.test(text("postalCode"))) {
      next.postalCode = "Check the ZIP.";
    }
    if (!text("contactName")) next.contactName = "Enter a name.";
    for (const name of ["contactEmail", "invoiceEmail"]) {
      if (!isEmail(text(name))) next[name] = "Check the email address.";
    }
    setErrors(next);
    if (focusFirstError(form, next)) return;
    save.mutate({
      billing: {
        legalName: text("legalName"),
        street: text("street"),
        city: text("city"),
        state,
        postalCode: text("postalCode"),
        contactName: text("contactName"),
        contactEmail: text("contactEmail"),
        invoiceEmail: text("invoiceEmail"),
        taxId: text("taxId") || null,
      },
    });
  }
  return (
    <FormDialog
      title="Edit billing and tax"
      mobileTitle="Billing and tax"
      description="These appear on every Linnium invoice."
      what="the billing details"
      error={save.error}
      pending={save.isPending}
      onSubmit={(event) => submit(event.currentTarget)}
      submit="Save changes"
      hint={hint}
    >
      <Field label="Legal name" error={errors.legalName}>
        <Input name="legalName" defaultValue={billing.legalName} />
      </Field>
      <Field label="Billing address" error={errors.street}>
        <Input name="street" defaultValue={billing.street} />
      </Field>
      <div className="grid grid-cols-[1fr_--spacing(21)_--spacing(23)] items-start gap-2.5 md:grid-cols-[1fr_--spacing(27.5)_--spacing(30)] md:gap-3">
        <Field label="City" error={errors.city}>
          <Input name="city" defaultValue={billing.city} />
        </Field>
        <Field label="State">
          <Select
            value={state}
            onValueChange={setState}
            options={stateOptions}
          />
        </Field>
        <Field label={centered ? "ZIP code" : "ZIP"} error={errors.postalCode}>
          <Input
            name="postalCode"
            inputMode="numeric"
            maxLength={10}
            defaultValue={billing.postalCode}
          />
        </Field>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2 md:gap-3">
        <Field label="Billing contact" error={errors.contactName}>
          <Input name="contactName" defaultValue={billing.contactName} />
        </Field>
        <Field label="Contact email" error={errors.contactEmail}>
          <Input
            name="contactEmail"
            type="email"
            defaultValue={billing.contactEmail}
          />
        </Field>
        <Field label="Invoice email" error={errors.invoiceEmail}>
          <Input
            name="invoiceEmail"
            type="email"
            defaultValue={billing.invoiceEmail}
          />
        </Field>
        <Field label="Tax ID (optional)">
          <Input
            name="taxId"
            autoFocus={focus === "taxId"}
            defaultValue={billing.taxId ?? ""}
          />
        </Field>
      </div>
    </FormDialog>
  );
}

export function RegionDialog({ close }: Close) {
  const region = useDetails().data?.region;
  const save = useSaveDetails("Region and format", close);
  const [changes, setChanges] = useState<
    Partial<Omit<BusinessDetails["region"], "city">>
  >({});
  if (!region) return null;
  const value = { ...region, ...changes };
  return (
    <FormDialog
      title="Edit region and format"
      mobileTitle="Region and format"
      description="Products use these by default. Each location can have its own time zone."
      size="small"
      what="the region"
      error={save.error}
      pending={save.isPending}
      disabled={Object.keys(changes).length === 0}
      onSubmit={() => save.mutate({ region: changes })}
      submit="Save changes"
    >
      <Field label="Time zone">
        <Select
          value={value.timeZone}
          onValueChange={(timeZone) => setChanges({ ...changes, timeZone })}
          options={zoneOptions(region.timeZone)}
        />
      </Field>
      <Field label="Date format">
        <Select
          value={value.dateFormat}
          onValueChange={(next) =>
            setChanges({
              ...changes,
              dateFormat: next as typeof value.dateFormat,
            })
          }
          options={[
            { value: "month-first", label: "Month first" },
            { value: "day-first", label: "Day first" },
          ]}
        />
      </Field>
      <Field label="Week starts on">
        <Select
          value={value.weekStartsOn}
          onValueChange={(next) =>
            setChanges({
              ...changes,
              weekStartsOn: next as typeof value.weekStartsOn,
            })
          }
          options={[
            { value: "monday", label: "Monday" },
            { value: "sunday", label: "Sunday" },
          ]}
        />
      </Field>
    </FormDialog>
  );
}

const became = (from: string, to: string) => (
  <span className="inline-flex items-center gap-1.5">
    {from}
    <ArrowRight aria-hidden className="size-3.5" />
    <span className="sr-only">to</span>
    {to}
  </span>
);

/** Figma 60:8574 and 60:10980 */
export function TransferDialog({
  memberId,
  close,
}: Close & { memberId?: string }) {
  const { me } = useBusiness();
  const toast = useToast();
  const team = useTeam().data;
  const admins = team?.members.filter(({ roleId }) => roleId === "admin") ?? [];
  const [picked, setPicked] = useState(memberId);
  const next = admins.find(({ id }) => id === picked) ?? admins[0];
  const first = next?.name.split(" ")[0];
  const days = plural(appConfig.invites.expireAfterDays, "day");
  const save = useSave({
    save: requestOwnershipTransfer,
    onSaved: () => {
      close();
      // TODO(copy): no toast is drawn for this.
      toast({
        title: `Request sent to ${next?.name}`,
        detail: `You stay the owner until ${first} accepts.`,
      });
    },
  });
  return (
    <ConfirmDialog
      title="Transfer ownership"
      description="The new owner controls billing and can close the account. You’ll become an admin."
      leading="info"
      icon={Building2}
      what="the request"
      error={save.error}
      pending={save.isPending}
      disabled={!next}
      onSubmit={() => next && save.mutate(next.id)}
      submit="Send transfer request"
    >
      <Field label="New owner" helper="Only admins can become the owner.">
        <Select
          value={next?.id ?? ""}
          onValueChange={setPicked}
          // TODO(copy): Figma has no version without admins.
          placeholder={team ? "Nobody is an admin yet" : "Loading"}
          disabled={admins.length === 0}
          options={admins.map(({ id, name }) => ({
            value: id,
            label: `${name} · Admin`,
          }))}
        />
      </Field>
      {next && (
        <>
          <Breakdown
            rows={[
              { label: next.name, value: became("Admin", "Owner") },
              { label: `You, ${me.name}`, value: became("Owner", "Admin") },
            ]}
          />
          <Note tone="info">
            {first} gets an email to accept. Nothing changes until they do. The
            request expires in {days}.
          </Note>
        </>
      )}
    </ConfirmDialog>
  );
}

const DAY = 86_400_000;

/** Figma 60:8750 and 60:11146 */
export function CloseAccountDialog() {
  const { me, business, dates } = useBusiness();
  const billing = useBilling().data;
  const team = useTeam().data;
  const { signOut } = useSignOut();
  const [typed, setTyped] = useState("");
  const days = appConfig.billing.reopenClosedAccountDays;
  const save = useSave({
    save: closeAccount,
    // Everyone is signed out, including the owner.
    onSaved: signOut,
  });
  const subscription = billing?.subscriptions[0];
  const after = (iso: string, count: number) =>
    new Date(Date.parse(iso) + count * DAY).toISOString();
  return (
    <ConfirmDialog
      title={`Close ${business.name}?`}
      description={`This cancels every Linnium product and deletes your data after ${days} days. You can undo it until then.`}
      leading="error"
      danger
      what="the change"
      error={save.error}
      pending={save.isPending || save.isSuccess}
      disabled={typed.trim() !== business.name || !billing || !team}
      onSubmit={() => save.mutate(typed.trim())}
      submit="Close account"
    >
      <Breakdown
        rows={[
          {
            label: "Final bill",
            value:
              billing &&
              `${money(billing.balanceDue)}${subscription && billing.balanceDue === 0 ? `, paid through ${dates.shortDate(after(subscription.renewsAt, -1))}` : ""}`,
          },
          { label: "Products canceled", value: "Repyx" },
          {
            label: "People signed out",
            value:
              team &&
              [
                plural(team.members.length, "person", "people"),
                team.invites.length && plural(team.invites.length, "invite"),
              ]
                .filter(Boolean)
                .join(", "),
          },
          { label: "Data deleted on", value: dates.date(after(me.now, days)) },
        ]}
      />
      {links.exportData && (
        <TextButton asChild className="gap-1 self-start">
          <ExternalLink href={links.exportData}>
            <Download aria-hidden />
            Export your data first
          </ExternalLink>
        </TextButton>
      )}
      <Field label={`Type ${business.name} to confirm`}>
        <Input
          autoComplete="off"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
      </Field>
    </ConfirmDialog>
  );
}
