"use client";

import {
  createRole,
  deleteRole,
  invitePeople,
  removeMember,
  rolePermissions,
  updateMember,
  updateRole,
  type Member,
  type ProductAccess,
  type Role,
  type RoleInput,
  type RolePermission,
  type Team,
} from "@linnium/api-client/account";
import { appConfig } from "@linnium/config/app-config";
import {
  Avatar,
  Checkbox,
  cn,
  Field,
  Input,
  Note,
  RepyxMark,
  Select,
  Switch,
  useToast,
} from "@linnium/ui";
import { Box, History, UserPlus, Users, X } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { canGiveRole } from "@/lib/access";
import { plural } from "@/lib/format";
import { hostOf, links } from "@/lib/links";
import { planCopy } from "@/lib/plan-copy";
import { keys, useTeam } from "@/lib/queries";
import { useCenteredDialogs } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";
import { ConfirmDialog, Consequences, FormDialog } from "./form-dialog";

/**
 * Roles this person may hand out. The one someone has now stays in the list,
 * so the box is never empty.
 */
export function useRoleOptions(team: Team, currentId?: string) {
  const { permissions } = useBusiness().business;
  return team.roles
    .filter(({ id }) => id !== "owner")
    .map((role) => ({
      value: role.id,
      label: role.name,
      disabled: role.id !== currentId && !canGiveRole(role, permissions),
    }));
}

/** Changes someone's role or product access, with a toast that can undo it. */
export function useMemberChange(member: Member) {
  const toast = useToast();
  const { business } = useBusiness();
  const team = useTeam().data;
  type Changes = { roleId?: string; access?: ProductAccess };
  const undo = useSave({
    save: (id, changes: Changes) => updateMember(id, member.id, changes),
    into: keys.team,
  });
  const before = { roleId: member.roleId, access: member.access };
  return useSave({
    save: (id, changes: Changes) => updateMember(id, member.id, changes),
    into: keys.team,
    onSaved: (_, changes) => {
      const old = team?.roles.find(({ id }) => id === before.roleId);
      const canUndo =
        before.roleId === changes.roleId ||
        !changes.roleId ||
        (old && canGiveRole(old, business.permissions));
      const role = team?.roles.find(({ id }) => id === changes.roleId);
      toast({
        // TODO(copy): only the role version is drawn.
        title:
          role && changes.roleId !== before.roleId
            ? `${member.name} is now ${role.name}`
            : `${member.name}’s access changed`,
        detail: "Logged in Activity. Their access changed right away.",
        action: canUndo
          ? {
              label: "Undo",
              altText: `Change ${member.name} back on the Team page`,
              onClick: () => undo.mutate(before),
              undo: true,
            }
          : undefined,
      });
    },
  });
}

/** Several addresses in one box. Comma, space, Enter or paste adds one. */
function EmailsInput({
  id,
  describedBy,
  invalid,
  placeholder,
  emails,
  onEmails,
  text,
  onText,
}: {
  id: string;
  describedBy: string;
  invalid: boolean;
  placeholder: string;
  emails: string[];
  onEmails: (emails: string[]) => void;
  text: string;
  onText: (text: string) => void;
}) {
  const add = (value: string) => {
    onEmails(splitEmails(value, emails));
    onText("");
  };
  return (
    <div
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          document.getElementById(id)?.focus();
        }
      }}
      className={cn(
        "flex min-h-11 cursor-text flex-wrap items-center gap-2 rounded-md border border-field bg-surface-card px-3 py-1.5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-2 has-[input:focus-visible]:outline-focus",
        invalid && "border-error",
      )}
    >
      {emails.map((email) => (
        <span
          key={email}
          className="flex max-w-full items-center gap-1 rounded-sm border border-border bg-surface-subtle py-1 pr-1 pl-2.5 text-body-small text-text-primary"
        >
          <span className="truncate">{email}</span>
          <button
            type="button"
            aria-label={`Remove ${email}`}
            onClick={() => {
              onEmails(emails.filter((item) => item !== email));
              document.getElementById(id)?.focus();
            }}
            className="relative flex size-5 shrink-0 items-center justify-center rounded-xs text-text-secondary before:absolute before:-inset-1 hover:bg-surface-hover"
          >
            <X aria-hidden className="size-4" />
          </button>
        </span>
      ))}
      <input
        id={id}
        type="text"
        inputMode="email"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        placeholder={placeholder}
        value={text}
        onChange={(event) => {
          const { value } = event.target;
          if (/[,;\s]/.test(value)) add(value);
          else onText(value);
        }}
        onBlur={() => text && add(text)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && text) {
            event.preventDefault();
            add(text);
          } else if (event.key === "Backspace" && !text) {
            onEmails(emails.slice(0, -1));
          }
        }}
        className="h-7 min-w-35 flex-1 bg-transparent text-field text-text-primary outline-none placeholder:text-text-tertiary"
      />
    </div>
  );
}

const splitEmails = (value: string, emails: string[]) => [
  ...new Set([
    ...emails,
    ...value
      .toLowerCase()
      .split(/[,;\s]+/)
      .filter(Boolean),
  ]),
];
const looksLikeEmail = (value: string) => /^[^@]+@[^@]+\.[^@]+$/.test(value);

/** The Repyx row with a checkbox and the role inside Repyx. */
function ProductAccessField({
  helper,
  roles,
  checked,
  onChecked,
  roleName,
  onRoleName,
}: {
  helper: ReactNode;
  roles: string[];
  checked: boolean;
  onChecked: (checked: boolean) => void;
  roleName: string;
  onRoleName: (roleName: string) => void;
}) {
  const id = useId();
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="pb-1.5 text-body-small font-medium text-text-primary">
        Product access
      </legend>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3 rounded-lg border border-border px-3.5 py-3">
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={(next) => onChecked(next === true)}
        />
        <RepyxMark size={28} />
        <label
          htmlFor={id}
          className="flex min-w-0 flex-1 cursor-pointer flex-col"
        >
          <span className="text-body-small font-medium text-text-primary">
            Repyx
          </span>
          <span className="text-caption text-text-secondary">
            {hostOf(links.repyx)}
          </span>
        </label>
        <div className="flex items-center justify-between gap-3 max-md:w-full">
          <span
            aria-hidden
            className="text-caption text-text-secondary max-md:text-body-small"
          >
            Role in Repyx
          </span>
          <Select
            size="compact"
            label="Role in Repyx"
            disabled={!checked}
            value={roleName}
            onValueChange={onRoleName}
            options={roles.map((name) => ({ value: name, label: name }))}
          />
        </div>
      </div>
      <p className="text-caption text-text-secondary">{helper}</p>
    </fieldset>
  );
}

// TODO(copy): Figma only has the Member line.
const roleHelp: Record<string, string> = {
  admin:
    "Admins manage people, security and the business. They can see billing.",
  billing: "Billing can see and change plans, payment and invoices.",
};

/** Figma 14:948 and 59:1898 */
export function InviteDialog({ close }: { close: () => void }) {
  const { business } = useBusiness();
  const centered = useCenteredDialogs();
  const toast = useToast();
  const team = useTeam().data;
  const id = useId();
  const { perSend, expireAfterDays } = appConfig.invites;
  const roles = team?.productRoles.repyx ?? [];
  const [emails, setEmails] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [roleId, setRoleId] = useState("member");
  const [open, setOpen] = useState(true);
  const [pickedRole, setPickedRole] = useState<string>();
  const roleName = pickedRole ?? roles.at(-1) ?? "";
  const save = useSave({
    save: invitePeople,
    into: keys.team,
    onSaved: (_, { emails: sent }) => {
      close();
      // TODO(copy): no toast is drawn for this.
      toast({
        title:
          sent.length === 1 ? "Invite sent" : `${sent.length} invites sent`,
        detail:
          sent.length === 1
            ? `${sent[0]} has ${plural(expireAfterDays, "day")} to accept.`
            : `They have ${plural(expireAfterDays, "day")} to accept.`,
      });
    },
  });

  // TODO(copy): Figma has no wording for these.
  function submit() {
    const all = splitEmails(text, emails);
    const wrong = all.find((email) => !looksLikeEmail(email));
    const next = !all.length
      ? "Add at least one email address."
      : wrong
        ? `${wrong} doesn’t look like an email address.`
        : all.length > perSend
          ? `Send up to ${perSend} at a time.`
          : null;
    setEmails(all);
    setText("");
    setProblem(next);
    if (next) {
      document.getElementById(`${id}-emails`)?.focus();
      return;
    }
    save.mutate({
      emails: all,
      roleId,
      access: open ? { product: "repyx", roleName } : null,
    });
  }

  const options = useRoleOptions(
    team ?? {
      members: [],
      invites: [],
      roles: [],
      productRoles: { repyx: [] },
    },
  );
  const custom = team?.roles.find((role) => role.id === roleId)?.description;
  return (
    <FormDialog
      title={`Invite people to ${business.name}`}
      mobileTitle="Invite teammate"
      description="They get an email to set up a Linnium sign-in. One sign-in works across every Linnium product you give them."
      mobileDescription="They get an email to set up a Linnium sign-in. One sign-in works for every product you give them."
      what="the invite"
      error={save.error}
      pending={save.isPending}
      disabled={!team}
      onSubmit={submit}
      submit={emails.length > 1 ? "Send invites" : "Send invite"}
      hint={`Invites expire after ${plural(expireAfterDays, "day")}.`}
    >
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`${id}-emails`}
          className="self-start text-body-small font-medium text-text-primary"
        >
          Email addresses
        </label>
        <EmailsInput
          id={`${id}-emails`}
          describedBy={`${id}-help`}
          invalid={!!problem}
          placeholder={
            emails.length
              ? centered
                ? "Add another email"
                : "Add another"
              : ""
          }
          emails={emails}
          onEmails={(next) => {
            setEmails(next);
            setProblem(null);
          }}
          text={text}
          onText={setText}
        />
        <p
          id={`${id}-help`}
          aria-live="polite"
          className={cn(
            "text-caption",
            problem ? "font-medium text-error" : "text-text-secondary",
          )}
        >
          {problem ?? `Separate with commas. Up to ${perSend} at a time.`}
        </p>
      </div>
      <Field
        label="Account role"
        helper={
          roleId === "member"
            ? centered
              ? "Members only open the products you give them. They can’t see billing or account settings."
              : "Members only open the products you give them. No billing or account settings."
            : (custom ?? roleHelp[roleId])
        }
      >
        <Select value={roleId} onValueChange={setRoleId} options={options} />
      </Field>
      <ProductAccessField
        helper="You can change their role any time from inside Repyx."
        roles={roles}
        checked={open}
        onChecked={setOpen}
        roleName={roleName}
        onRoleName={setPickedRole}
      />
      {planCopy.teamBill && <Note tone="success">{planCopy.teamBill}</Note>}
    </FormDialog>
  );
}

/** From "Change role" and "Product access" in a member's menu. */
export function MemberAccessDialog({
  member,
  close,
}: {
  member: Member;
  close: () => void;
}) {
  const team = useTeam().data;
  if (!team) return null;
  return <MemberAccessForm member={member} team={team} close={close} />;
}

function MemberAccessForm({
  member,
  team,
  close,
}: {
  member: Member;
  team: Team;
  close: () => void;
}) {
  const [roleId, setRoleId] = useState(member.roleId);
  const [open, setOpen] = useState(!!member.access);
  const roles = [
    ...new Set([
      ...team.productRoles.repyx,
      ...(member.access ? [member.access.roleName] : []),
    ]),
  ];
  const [roleName, setRoleName] = useState(
    member.access?.roleName ?? roles.at(-1) ?? "",
  );
  const options = useRoleOptions(team, member.roleId);
  const save = useMemberChange(member);
  const access = open ? { product: "repyx" as const, roleName } : null;
  const changed =
    roleId !== member.roleId || access?.roleName !== member.access?.roleName;
  return (
    <FormDialog
      // TODO(copy): this dialog is not drawn. It reuses the invite fields.
      title={`Change access for ${member.name}`}
      mobileTitle="Change access"
      description="The change applies right away in every Linnium product."
      what="the change"
      error={save.error}
      pending={save.isPending}
      disabled={!changed}
      onSubmit={() =>
        save.mutate({ roleId, access }, { onSuccess: () => close() })
      }
      submit="Save changes"
      hint="Role changes are logged in Activity."
    >
      <Field label="Account role">
        <Select value={roleId} onValueChange={setRoleId} options={options} />
      </Field>
      <ProductAccessField
        helper="You can change their role any time from inside Repyx."
        roles={roles}
        checked={open}
        onChecked={setOpen}
        roleName={roleName}
        onRoleName={setRoleName}
      />
    </FormDialog>
  );
}

const permissionGroups: {
  title: string;
  items: { name: RolePermission; label: string; detail: string }[];
}[] = [
  {
    title: "Products",
    items: [
      {
        name: "products.open",
        label: "Sign in to the products they have access to",
        detail: "Every role can do this. You choose products per person.",
      },
    ],
  },
  {
    title: "Billing",
    items: [
      {
        name: "billing.view",
        label: "View plans and invoices",
        detail: "See subscriptions, invoices and the card on file.",
      },
      {
        name: "billing.manage",
        label: "Change plans and payment method",
        detail: "Upgrade, downgrade, cancel or update the card.",
      },
    ],
  },
  {
    title: "People",
    items: [
      {
        name: "team.invite",
        label: "Invite and remove people",
        detail: "Send invites and remove people from the account.",
      },
      {
        name: "team.roles",
        label: "Change roles and product access",
        detail: "Can’t give anyone more access than they have.",
      },
    ],
  },
  {
    title: "Security",
    items: [
      {
        name: "security.manage",
        label: "Manage security settings",
        detail: "Two-step rules, sessions and sign-in options.",
      },
    ],
  },
  {
    title: "Owner only",
    items: [
      {
        name: "account.own",
        label: "Transfer ownership or close the account",
        detail: "Only the owner can do this. It can’t be added to a role.",
      },
    ],
  },
];

const always: RolePermission = "products.open";
const never: RolePermission = "account.own";
/** What a role may hold. "business.manage" and the owner's own are left out. */
const givable = (role: Role | undefined) =>
  rolePermissions.filter(
    (name) => name !== never && role?.permissions.includes(name),
  );

/** Figma 17:769 and 59:1960. Edit and Duplicate reuse it. */
export function RoleDialog({
  role,
  copy = false,
  close,
}: {
  role?: Role;
  copy?: boolean;
  close: () => void;
}) {
  const { can } = useBusiness();
  const centered = useCenteredDialogs();
  const toast = useToast();
  const team = useTeam().data;
  const id = useId();
  const editing = role && !copy;
  const [name, setName] = useState(
    role ? role.name + (copy ? " copy" : "") : "",
  );
  const [description, setDescription] = useState(role?.description ?? "");
  const [startFrom, setStartFrom] = useState(role?.id ?? "member");
  const [granted, setGranted] = useState<RolePermission[]>(
    role ? givable(role) : [always],
  );
  const [problem, setProblem] = useState<string>();
  const save = useSave({
    save: (businessId, input: RoleInput) =>
      editing
        ? updateRole(businessId, role.id, input)
        : createRole(businessId, input),
    into: keys.team,
    onSaved: (_, input) => {
      close();
      // TODO(copy): no toast is drawn for this.
      toast({
        title: editing ? `${input.name} updated` : `${input.name} created`,
        detail: editing
          ? "Logged in Activity. Everyone with the role updated at once."
          : "Logged in Activity. You can give it to people now.",
      });
    },
  });

  function start(roleId: string) {
    setStartFrom(roleId);
    setGranted(
      givable(team?.roles.find((item) => item.id === roleId)).filter((item) =>
        can(item),
      ),
    );
  }

  return (
    <FormDialog
      // TODO(copy): only Create is drawn.
      title={editing ? `Edit ${role.name}` : "Create a custom role"}
      mobileTitle={editing ? "Edit role" : "Create role"}
      description="Choose exactly what this role can do in your Linnium account. You can change it later, and everyone with the role updates at once."
      mobileDescription={null}
      size="medium"
      what="the role"
      error={save.error}
      pending={save.isPending}
      disabled={!team}
      onSubmit={(event) => {
        if (!name.trim()) {
          setProblem("Give the role a name.");
          event.currentTarget.querySelector("input")?.focus();
          return;
        }
        save.mutate({
          name: name.trim(),
          description: description.trim() || null,
          permissions: granted,
        });
      }}
      submit={editing ? "Save changes" : "Create role"}
      hint="Role changes are logged in Activity."
    >
      <div className="flex gap-3 max-md:flex-col max-md:gap-4">
        <Field label="Role name" error={problem} className="flex-1">
          <Input
            maxLength={40}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setProblem(undefined);
            }}
          />
        </Field>
        {!editing && team && (
          <Field
            label="Start from"
            helper={
              centered
                ? undefined
                : "Copies a built-in role’s permissions as a starting point."
            }
            className="md:w-45"
          >
            <Select
              value={startFrom}
              onValueChange={start}
              options={team.roles
                .filter((item) => item.id !== "owner")
                .map((item) => ({ value: item.id, label: item.name }))}
            />
          </Field>
        )}
      </div>
      <Field
        label="Description"
        helper={
          centered
            ? "Shown to admins when they pick a role for someone."
            : "Shown when someone picks a role."
        }
      >
        <Input
          maxLength={120}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>
      <div className="flex flex-col gap-1.5">
        <h3 className="text-body-small font-medium text-text-primary">
          Permissions
        </h3>
        <div className="overflow-hidden rounded-lg border border-border">
          {permissionGroups.map((group) => (
            <div
              key={group.title}
              role="group"
              aria-label={group.title}
              className="border-t border-border first:border-t-0"
            >
              <p
                aria-hidden
                className="bg-surface-subtle px-3.5 py-1.75 text-label text-text-secondary"
              >
                {group.title}
              </p>
              {group.items.map((item) => {
                const labelId = `${id}-${item.name}`;
                const locked =
                  item.name === always ||
                  item.name === never ||
                  !can(item.name);
                return (
                  <div
                    key={item.name}
                    className="flex items-center gap-3 border-t border-border px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        id={labelId}
                        className={cn(
                          "text-body-small font-medium",
                          item.name === never
                            ? "text-text-secondary"
                            : "text-text-primary",
                        )}
                      >
                        {item.label}
                      </p>
                      <p className="text-caption text-text-secondary">
                        {item.detail}
                      </p>
                    </div>
                    <Switch
                      aria-labelledby={labelId}
                      checked={granted.includes(item.name)}
                      disabled={locked}
                      onCheckedChange={(on) =>
                        setGranted((current) =>
                          // Changing billing is no use without seeing it.
                          rolePermissions.filter((name) =>
                            name === item.name
                              ? on
                              : item.name === "billing.manage" &&
                                  on &&
                                  name === "billing.view"
                                ? true
                                : item.name === "billing.view" &&
                                    !on &&
                                    name === "billing.manage"
                                  ? false
                                  : current.includes(name),
                          ),
                        )
                      }
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </FormDialog>
  );
}

export function DeleteRoleDialog({
  role,
  close,
}: {
  role: Role;
  close: () => void;
}) {
  const toast = useToast();
  const team = useTeam().data;
  const people = team?.members.filter(({ roleId }) => roleId === role.id);
  const invites = team?.invites.filter(({ roleId }) => roleId === role.id);
  const save = useSave({
    save: (id) => deleteRole(id, role.id),
    into: keys.team,
    onSaved: () => {
      close();
      toast({ title: `${role.name} deleted`, detail: "Logged in Activity." });
    },
  });
  // TODO(copy): this confirm is mentioned on the Team page but not drawn.
  const names = new Intl.ListFormat("en-US").format([
    ...(people ?? []).map(({ name }) => name),
    ...(invites ?? []).map(({ email }) => email),
  ]);
  return (
    <ConfirmDialog
      title={`Delete ${role.name}?`}
      description={
        names
          ? `${names} ${(people?.length ?? 0) + (invites?.length ?? 0) === 1 ? "moves" : "move"} to Member right away. Product access stays the same.`
          : "Nobody has this role right now."
      }
      leading="error"
      icon={Users}
      danger
      what="the change"
      error={save.error}
      pending={save.isPending}
      onSubmit={() => save.mutate(undefined)}
      submit="Delete role"
    />
  );
}

/** Figma 60:8273 and 60:10810. Written with "they" for everyone. */
export function RemoveMemberDialog({
  member,
  close,
}: {
  member: Member;
  close: () => void;
}) {
  const { business } = useBusiness();
  const toast = useToast();
  const team = useTeam().data;
  const first = member.name.split(" ")[0];
  const save = useSave({
    save: (id) => removeMember(id, member.id),
    into: keys.team,
    onSaved: () => {
      close();
      // TODO(copy): no toast is drawn for this.
      toast({
        title: `${member.name} was removed`,
        detail: "Logged in Activity. They’re signed out everywhere.",
      });
    },
  });
  return (
    <ConfirmDialog
      title={`Remove ${member.name}?`}
      description={`They’re signed out of every Linnium product right away and can’t sign in to ${business.name} again.`}
      leading="error"
      icon={Users}
      danger
      what="the change"
      error={save.error}
      pending={save.isPending}
      onSubmit={() => save.mutate(undefined)}
      submit={`Remove ${first}`}
    >
      <div className="flex items-center gap-3 rounded-lg bg-surface-subtle px-3 py-2.5">
        <Avatar name={member.name} />
        <div className="min-w-0">
          <p className="text-body-small font-medium text-text-primary">
            {member.name}
          </p>
          <p className="text-caption text-text-secondary">
            {team?.roles.find(({ id }) => id === member.roleId)?.name}{" "}
            &nbsp;·&nbsp;{" "}
            {member.access
              ? `Repyx as ${member.access.roleName}`
              : "No product access"}
          </p>
        </div>
      </div>
      <Consequences
        items={[
          [History, "Their past activity stays in Activity"],
          [Box, "What they made in Repyx stays with your business"],
          [UserPlus, "You can invite them again any time"],
        ]}
      />
    </ConfirmDialog>
  );
}
