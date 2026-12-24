"use client";

import {
  addLocation,
  updateLocation,
  type Location,
  type LocationInput,
} from "@linnium/api-client/account";
import {
  Checkbox,
  Field,
  Input,
  Note,
  RepyxMark,
  Select,
  useToast,
} from "@linnium/ui";
import { useId, useState } from "react";
import { useBusiness } from "@/components/business-provider";
import { planCopy } from "@/lib/plan-copy";
import { keys, useProducts } from "@/lib/queries";
import { stateOptions, zoneOptions } from "@/lib/us";
import { useCenteredDialogs } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";
import { FormDialog } from "./form-dialog";
import { focusFirstError, readText } from "./form-values";

/** Figma 23:1113 and 38:1566. Edit uses the same fields. */
export function LocationDialog({
  location,
  close,
}: {
  location?: Location;
  close: () => void;
}) {
  const { business } = useBusiness();
  const centered = useCenteredDialogs();
  const toast = useToast();
  const id = useId();
  const subscription = useProducts().data?.products[0]?.subscription;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState(location?.state);
  const [timeZone, setTimeZone] = useState(
    location?.timeZone ?? business.timeZone,
  );
  const [inRepyx, setInRepyx] = useState(
    location ? location.products.includes("repyx") : true,
  );
  const wasInRepyx = !!location?.products.includes("repyx");
  const save = useSave({
    save: (businessId, input: LocationInput) =>
      location
        ? updateLocation(businessId, location.id, input)
        : addLocation(businessId, input),
    into: keys.locations,
    onSaved: (_, { name }) => {
      close();
      // TODO(copy): no toast is drawn for this.
      toast({
        title: location ? `${name} updated` : `${name} added`,
        detail: location
          ? "Logged in Activity."
          : "Logged in Activity. Set up hours, classes and rooms in Repyx.",
      });
    },
  });

  // TODO(copy): Figma has no wording for these errors.
  function submit(form: HTMLFormElement) {
    const text = readText(form);
    const next: Record<string, string> = {};
    if (!text("name")) next.name = "Enter a name.";
    if (!text("street")) next.street = "Enter the street address.";
    if (!text("city")) next.city = "Enter the city.";
    if (!state) next.state = "Pick a state.";
    if (!/^\d{5}(-\d{4})?$/.test(text("postalCode"))) {
      next.postalCode = "Check the ZIP.";
    }
    setErrors(next);
    if (focusFirstError(form, next) || !state) return;
    save.mutate({
      name: text("name"),
      street: text("street"),
      city: text("city"),
      state,
      postalCode: text("postalCode"),
      phone: text("phone") || null,
      timeZone,
      products: inRepyx ? ["repyx"] : [],
    });
  }

  // TODO(copy): Figma says "No change to your bill", from the old lineup.
  const impact =
    inRepyx === wasInRepyx ? (
      <Note tone="success">No change to your bill.</Note>
    ) : (
      subscription && (
        <Note tone="info">
          {inRepyx
            ? planCopy.addLocation(subscription)
            : planCopy.removeLocation(subscription)}
          .
        </Note>
      )
    );

  return (
    <FormDialog
      title={location ? `Edit ${location.name}` : "Add a location"}
      mobileTitle={location ? "Edit location" : "Add location"}
      description={
        location
          ? "Hours, classes and rooms are set up inside each product."
          : "Add it once here. Hours, classes and rooms are set up inside each product."
      }
      mobileDescription={null}
      what="the location"
      error={save.error}
      pending={save.isPending}
      onSubmit={(event) => submit(event.currentTarget)}
      submit={location ? "Save changes" : "Add location"}
      hint={
        location
          ? "Changes are logged in Activity."
          : "Adding a location is logged in Activity."
      }
      mobileHint={null}
      aboveSubmit={impact}
    >
      <Field label="Location name" error={errors.name}>
        <Input name="name" maxLength={80} defaultValue={location?.name} />
      </Field>
      <Field label="Street address" error={errors.street}>
        <Input
          name="street"
          autoComplete="off"
          defaultValue={location?.street}
        />
      </Field>
      <div className="grid grid-cols-[1fr_--spacing(21)_--spacing(23)] items-start gap-2.5 md:grid-cols-[1fr_--spacing(27.5)_--spacing(30)] md:gap-3">
        <Field label="City" error={errors.city}>
          <Input name="city" autoComplete="off" defaultValue={location?.city} />
        </Field>
        <Field label="State" error={errors.state}>
          <Select
            value={state ?? ""}
            onValueChange={setState}
            options={stateOptions}
          />
        </Field>
        <Field label={centered ? "ZIP code" : "ZIP"} error={errors.postalCode}>
          <Input
            name="postalCode"
            inputMode="numeric"
            autoComplete="off"
            maxLength={10}
            defaultValue={location?.postalCode}
          />
        </Field>
      </div>
      <div className="grid gap-4 md:grid-cols-2 md:gap-3">
        <Field label="Phone">
          <Input
            name="phone"
            type="tel"
            autoComplete="off"
            defaultValue={location?.phone ?? ""}
          />
        </Field>
        <Field label="Time zone">
          <Select
            value={timeZone}
            onValueChange={setTimeZone}
            options={zoneOptions(timeZone)}
          />
        </Field>
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="pb-1.5 text-body-small font-medium text-text-primary">
          Use this location in
        </legend>
        <div className="flex items-center gap-3 rounded-lg border border-border px-3.5 py-3">
          <Checkbox
            id={id}
            checked={inRepyx}
            onCheckedChange={(next) => setInRepyx(next === true)}
          />
          <RepyxMark size={28} />
          <label htmlFor={id} className="flex flex-1 cursor-pointer flex-col">
            <span className="text-body-small font-medium text-text-primary">
              Repyx
            </span>
            <span className="text-caption text-text-secondary">
              {subscription && planCopy.locationsInUse(subscription)}
            </span>
          </label>
        </div>
      </fieldset>
      {centered && impact}
    </FormDialog>
  );
}
