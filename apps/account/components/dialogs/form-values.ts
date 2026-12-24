/** Reads a text field by name, trimmed. */
export function readText(form: HTMLFormElement) {
  const fields = new FormData(form);
  return (name: string) => String(fields.get(name) ?? "").trim();
}

/** Moves to the first field with an error. False when there are none. */
export function focusFirstError(
  form: HTMLFormElement,
  errors: Record<string, string>,
) {
  if (Object.keys(errors).length === 0) return false;
  // The fields are only marked once React has rendered the errors.
  requestAnimationFrame(() =>
    form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
  );
  return true;
}
