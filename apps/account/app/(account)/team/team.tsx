"use client";

import {
  remindTwoStep,
  resendInvite,
  revokeInvite,
  rolePermissions,
  type Member,
  type RolePermission,
  type Role,
  type Team,
} from "@linnium/api-client/account";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  ChipGroup,
  cn,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogTitle,
  EmptyState,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  RepyxMark,
  Search,
  Select,
  SheetContent,
  Switch,
  Table,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TextButton,
  useToast,
} from "@linnium/ui";
import {
  Check,
  ChevronRight,
  Ellipsis,
  Mail,
  Plus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useId, useState } from "react";
import { useBusiness } from "@/components/business-provider";
import { useOpenDialog } from "@/components/dialogs/provider";
import { useMemberChange, useRoleOptions } from "@/components/dialogs/team";
import { ExternalLink } from "@/components/external";
import { Page } from "@/components/page";
import { Async, RowsSkeleton, Section } from "@/components/section";
import { endSentence, plural } from "@/lib/format";
import { links } from "@/lib/links";
import { planCopy } from "@/lib/plan-copy";
import { keys, useTeam } from "@/lib/queries";
import { useSaveFailed } from "@/lib/save-failed";
import { useDesktop } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";

export function TeamPage() {
  const { business, can } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const query = useTeam();
  return (
    <Page
      title="Team"
      description={
        desktop
          ? `People who can sign in to ${endSentence(business.name)} Account roles control billing and settings. Roles inside a product are set in that product.`
          : `People who can sign in to ${endSentence(business.name)} Roles inside a product are set in that product.`
      }
      actions={
        can("team.invite") && (
          <Button onClick={() => openDialog({ name: "invite" })}>
            <UserPlus aria-hidden />
            Invite teammate
          </Button>
        )
      }
      note="Every invite, removal and role change is listed in Activity, with who made it."
    >
      <Async
        query={query}
        label="your team"
        loading={
          <Card>
            <RowsSkeleton rows={5} avatar />
          </Card>
        }
      >
        {(team) => (
          <>
            <Members team={team} />
            <Invites team={team} />
            <Roles team={team} />
          </>
        )}
      </Async>
    </Page>
  );
}

const accessText = (access: Member["access"]) =>
  access ? `Repyx as ${access.roleName}` : "No product access";

const roleOf = (team: Team, roleId: string) =>
  team.roles.find(({ id }) => id === roleId);

/** Emails setup steps to someone without two-step. */
function useReminder() {
  const toast = useToast();
  const saveFailed = useSaveFailed();
  const send = useSave({ save: remindTwoStep });
  return function remind(member: Member) {
    send.mutate(member.id, {
      onError: () => saveFailed("the reminder", () => remind(member)),
      onSuccess: () => toast({ title: `Reminder sent to ${member.name}` }),
    });
  };
}

function Members({ team }: { team: Team }) {
  const { me, can } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const remind = useReminder();
  const [text, setText] = useState("");
  const [roleId, setRoleId] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const q = text.trim().toLowerCase();
  const members = team.members.filter(
    (member) =>
      (roleId === "all" || member.roleId === roleId) &&
      `${member.name} ${member.email}`.toLowerCase().includes(q),
  );
  const missing = team.members.filter(({ twoStep }) => !twoStep);
  const first = missing[0]?.name.split(" ")[0];
  const isMe = (member: Member) => member.email === me.email;
  const alone = team.members.length === 1;

  const filters = (
    <>
      <Search
        label="Search people"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="max-lg:flex-1 lg:w-60"
      />
      <Select
        size="compact"
        label="Filter by role"
        value={roleId}
        onValueChange={setRoleId}
        options={[
          { value: "all", label: "All roles" },
          ...team.roles.map(({ id, name }) => ({ value: id, label: name })),
        ]}
      />
    </>
  );
  const nobody = members.length === 0 && (
    <p
      role="status"
      className="px-5 py-10 text-center text-body-small text-text-secondary"
    >
      {/* TODO(copy): no "nobody found" text is designed. */}
      Nobody matches your search.
    </p>
  );
  const footer = (
    <div className="flex items-center justify-between gap-3">
      <p>
        {plural(team.members.length, "member")}. {planCopy.teamBill}
      </p>
      {first && desktop && can("team.invite") && (
        <TextButton onClick={() => remind(missing[0]!)}>
          Remind {first} to turn on two-step
        </TextButton>
      )}
    </div>
  );
  const empty = alone && (
    <EmptyState
      icon={Users}
      title="You’re the only one here"
      className="border-t border-border"
      actions={
        <>
          {can("team.invite") && (
            <Button size="small" onClick={() => openDialog({ name: "invite" })}>
              Invite teammate
            </Button>
          )}
          {links.aboutRoles && (
            <Button asChild size="small" variant="ghost">
              <ExternalLink href={links.aboutRoles}>
                Learn about roles
              </ExternalLink>
            </Button>
          )}
        </>
      }
    >
      {planCopy.teamEmpty}
    </EmptyState>
  );

  if (!desktop) {
    const open = team.members.find(({ id }) => id === openId);
    return (
      <>
        {!alone && <div className="flex items-center gap-2">{filters}</div>}
        <Section title="Members" count={team.members.length} bare>
          <Card aria-label="Member list">
            {nobody}
            <ul>
              {members.map((member) => (
                <li
                  key={member.id}
                  className="border-t border-border first:border-t-0"
                >
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setOpenId(member.id)}
                    className="flex w-full items-center gap-3 px-3.5 py-3 text-left field-focus"
                  >
                    <Avatar name={member.name} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-body-small font-medium text-text-primary">
                        {member.name}
                        {isMe(member) && <Badge>You</Badge>}
                        {!member.twoStep && (
                          <Badge tone="warning">Two-step off</Badge>
                        )}
                      </span>
                      <span className="truncate text-caption text-text-secondary">
                        {member.email}
                      </span>
                      <span className="text-caption text-text-primary">
                        {roleOf(team, member.roleId)?.name} &nbsp;·&nbsp;{" "}
                        {accessText(member.access)}
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden
                      className="size-5 shrink-0 text-text-secondary"
                    />
                  </button>
                </li>
              ))}
            </ul>
            {empty}
            <div className="border-t border-border bg-surface-subtle px-3.5 py-2.5 text-caption text-text-secondary">
              {footer}
            </div>
          </Card>
          <Dialog
            open={!!open}
            onOpenChange={(next) => !next && setOpenId(null)}
          >
            {open && (
              <MemberSheet
                member={open}
                team={team}
                close={() => setOpenId(null)}
              />
            )}
          </Dialog>
        </Section>
      </>
    );
  }

  return (
    <Section
      title="Members"
      count={team.members.length}
      className="rounded-xl"
      header={(titleId) => (
        <div className="flex items-center gap-3 border-b border-border px-5 py-3">
          <h2 id={titleId} className="text-card-title text-text-primary">
            Members
          </h2>
          <Badge>{team.members.length}</Badge>
          <div className="ml-auto flex items-center gap-2.5">
            {!alone && filters}
          </div>
        </div>
      )}
      footer={footer}
      plainFooter
    >
      {nobody || (
        <Table>
          <TableHeader>
            <tr>
              <TableHead className="w-80">Name</TableHead>
              <TableHead className="w-42.5">Account role</TableHead>
              <TableHead>Product access</TableHead>
              <TableHead className="w-30">Two-step</TableHead>
              <TableHead className="w-37.5">Last active</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </tr>
          </TableHeader>
          <tbody>
            {members.map((member) => (
              <MemberRow
                key={member.id}
                member={member}
                team={team}
                isMe={isMe(member)}
              />
            ))}
          </tbody>
        </Table>
      )}
      {empty}
    </Section>
  );
}

function RoleSelect({
  member,
  team,
  size,
  disabled,
  value,
  onChange,
}: {
  member: Member;
  team: Team;
  size: "compact" | "field";
  disabled?: boolean;
  value: string;
  onChange: (roleId: string) => void;
}) {
  const options = useRoleOptions(team, member.roleId);
  return (
    <Select
      size={size}
      label={`Account role for ${member.name}`}
      disabled={disabled}
      value={value}
      onValueChange={onChange}
      options={options}
    />
  );
}

function MemberRow({
  member,
  team,
  isMe,
}: {
  member: Member;
  team: Team;
  isMe: boolean;
}) {
  const { can, dates } = useBusiness();
  const openDialog = useOpenDialog();
  const saveFailed = useSaveFailed();
  const remind = useReminder();
  const save = useMemberChange(member);
  const changeRole = (roleId: string) =>
    save.mutate(
      { roleId },
      { onError: () => saveFailed("the role", () => changeRole(roleId)) },
    );
  const openAccess = () => openDialog({ name: "member-access", member });
  const isOwner = member.roleId === "owner";
  const editable = can("team.roles") && !isOwner && !isMe;
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <Avatar name={member.name} />
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-medium">
              {member.name}
              {isMe && <Badge>You</Badge>}
            </p>
            <p className="truncate text-caption text-text-secondary">
              {member.email}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        {editable ? (
          <RoleSelect
            member={member}
            team={team}
            size="compact"
            disabled={save.isPending}
            value={(save.isPending && save.variables.roleId) || member.roleId}
            onChange={changeRole}
          />
        ) : (
          roleOf(team, member.roleId)?.name
        )}
      </TableCell>
      <TableCell className="text-text-secondary">
        {member.access ? (
          <span className="flex items-center gap-2">
            <RepyxMark size={20} />
            <span>
              <span className="font-medium text-text-primary">Repyx</span>{" "}
              &nbsp;as {member.access.roleName}
            </span>
          </span>
        ) : (
          "No product access"
        )}
      </TableCell>
      <TableCell>
        <Badge tone={member.twoStep ? "success" : "warning"}>
          {member.twoStep ? "On" : "Off"}
        </Badge>
      </TableCell>
      <TableCell className="text-text-secondary">
        {member.lastActiveAt ? dates.ago(member.lastActiveAt) : "Active now"}
      </TableCell>
      <TableCell className="py-1.5">
        {editable && (
          <Menu>
            <MenuTrigger asChild>
              <IconButton label={`Actions for ${member.name}`}>
                <Ellipsis aria-hidden />
              </IconButton>
            </MenuTrigger>
            <MenuContent>
              <MenuItem onSelect={openAccess}>Change role</MenuItem>
              <MenuItem onSelect={openAccess}>Product access</MenuItem>
              {!member.twoStep && (
                <MenuItem onSelect={() => remind(member)}>
                  Send two-step reminder
                </MenuItem>
              )}
              {can("account.own") && member.roleId === "admin" && (
                <MenuItem
                  onSelect={() =>
                    openDialog({ name: "transfer", memberId: member.id })
                  }
                >
                  Transfer ownership
                </MenuItem>
              )}
              {can("team.invite") && (
                <MenuItem
                  tone="danger"
                  onSelect={() => openDialog({ name: "remove-member", member })}
                >
                  Remove from account
                </MenuItem>
              )}
            </MenuContent>
          </Menu>
        )}
      </TableCell>
    </TableRow>
  );
}

// TODO(copy): Figma only has this line for Office manager ("Can view plans and
// invoices, and invite and remove people."). The rest follow its pattern.
const abilities: Record<RolePermission, string | null> = {
  "products.open": null,
  "billing.view": "view plans and invoices",
  "billing.manage": "change plans and payment method",
  "team.invite": "invite and remove people",
  "team.roles": "change roles and product access",
  "security.manage": "manage security settings",
  "account.own": "transfer ownership or close the account",
};

function describeRole(role: Role) {
  const list = rolePermissions
    .filter((name) => role.permissions.includes(name))
    .flatMap((name) => abilities[name] ?? []);
  if (list.length === 0) return "Can sign in to the products they have.";
  if (list.length === 1) return `Can ${list[0]}.`;
  return `Can ${list.slice(0, -1).join(", ")}, and ${list.at(-1)}.`;
}

function MemberSheet({
  member,
  team,
  close,
}: {
  member: Member;
  team: Team;
  close: () => void;
}) {
  const { me, business, can, dates } = useBusiness();
  const openDialog = useOpenDialog();
  const accessId = useId();
  const save = useMemberChange(member);
  const [roleId, setRoleId] = useState(member.roleId);
  const [access, setAccess] = useState(member.access);
  const changed =
    roleId !== member.roleId || access?.roleName !== member.access?.roleName;
  const role = roleOf(team, roleId);
  const editable =
    can("team.roles") && member.roleId !== "owner" && member.email !== me.email;
  return (
    <SheetContent aria-describedby={undefined}>
      <div className="flex shrink-0 items-center gap-3 px-4 pt-2 pb-3.5">
        <Avatar name={member.name} size="large" />
        <div className="min-w-0 flex-1">
          <DialogTitle className="text-card-title text-text-primary">
            {member.name}
          </DialogTitle>
          <p className="truncate text-caption text-text-secondary">
            {member.email} &nbsp;·&nbsp;{" "}
            {member.lastActiveAt
              ? `Active ${dates.ago(member.lastActiveAt).replace("Yesterday", "yesterday")}`
              : "Active now"}
          </p>
        </div>
        <DialogClose asChild>
          <IconButton label="Close">
            <X aria-hidden />
          </IconButton>
        </DialogClose>
      </div>
      <DialogBody className="gap-0 px-4 pb-4">
        <div className="flex flex-col gap-2 border-t border-border py-3.5">
          <p className="flex items-center gap-2 text-label text-text-primary">
            Account role
            {role?.isCustom && <Badge>Custom</Badge>}
          </p>
          {editable ? (
            <RoleSelect
              member={member}
              team={team}
              size="field"
              value={roleId}
              onChange={setRoleId}
            />
          ) : (
            <p className="text-body text-text-primary">{role?.name}</p>
          )}
          {role && (
            <p className="text-caption text-text-secondary">
              {describeRole(role)}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2.5 border-t border-border py-3.5">
          <p className="text-label text-text-primary">Product access</p>
          <div className="flex items-center gap-3">
            <RepyxMark size={36} />
            <div className="min-w-0 flex-1">
              <p
                id={accessId}
                className="text-body-small font-medium text-text-primary"
              >
                Repyx
              </p>
              <p className="text-caption text-text-secondary">
                {access
                  ? `${access.roleName} · change this in Repyx`
                  : "No product access"}
              </p>
            </div>
            <Switch
              aria-labelledby={accessId}
              checked={!!access}
              disabled={!editable}
              onCheckedChange={(on) => {
                const roleName =
                  member.access?.roleName ?? team.productRoles.repyx.at(-1);
                setAccess(
                  on && roleName ? { product: "repyx", roleName } : null,
                );
              }}
            />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-border py-3.5">
          <p className="text-label text-text-primary">Two-step verification</p>
          <Badge tone={member.twoStep ? "success" : "warning"}>
            {member.twoStep ? "On" : "Off"}
          </Badge>
        </div>
        {save.isError && (
          <Alert live tone="error" title="Couldn’t save the change">
            Nothing was changed. Check your connection and try again.
          </Alert>
        )}
      </DialogBody>
      {editable && (
        <DialogFooter className="px-4">
          {can("team.invite") && (
            <Button
              variant="danger-ghost"
              onClick={() => {
                close();
                openDialog({ name: "remove-member", member });
              }}
            >
              Remove from {business.name}
            </Button>
          )}
          <Button
            disabled={!changed || save.isPending}
            onClick={() =>
              save.mutate({ roleId, access }, { onSuccess: close })
            }
          >
            Save changes
          </Button>
        </DialogFooter>
      )}
    </SheetContent>
  );
}

function Invites({ team }: { team: Team }) {
  const { can, dates } = useBusiness();
  const desktop = useDesktop();
  const toast = useToast();
  const saveFailed = useSaveFailed();
  const resend = useSave({ save: resendInvite, into: keys.team });
  const revoke = useSave({ save: revokeInvite, into: keys.team });
  // The "Invite resent" toast in Figma has Undo, but an email that went out
  // cannot be taken back. Revoke does that job.
  const sendAgain = (invite: Team["invites"][number]) =>
    resend.mutate(invite.id, {
      onError: () => saveFailed("the invite", () => sendAgain(invite)),
      onSuccess: () =>
        toast({
          title: "Invite resent",
          detail: `${invite.email} will get a new link.`,
        }),
    });
  const takeBack = (invite: Team["invites"][number]) =>
    revoke.mutate(invite.id, {
      onError: () => saveFailed("the change", () => takeBack(invite)),
      onSuccess: () =>
        // TODO(copy): no toast is drawn for this.
        toast({
          title: "Invite revoked",
          detail: `The link sent to ${invite.email} no longer works.`,
        }),
    });
  return (
    <Section title="Pending invites" count={team.invites.length}>
      {team.invites.length === 0 ? (
        <p className="px-5 py-6 text-center text-body-small text-text-secondary">
          No pending invites. Invites you send show here until they’re accepted.
        </p>
      ) : (
        <ul>
          {team.invites.map((invite) => {
            const days = dates.daysFromNow(invite.expiresAt);
            const expires =
              days > 1
                ? `Expires in ${days} days`
                : days === 1
                  ? "Expires tomorrow"
                  : days === 0
                    ? "Expires today"
                    : "Expired";
            const role = roleOf(team, invite.roleId)?.name;
            const buttons = can("team.invite") && (
              <>
                <Button
                  size={desktop ? "small" : "default"}
                  variant="secondary"
                  className="max-lg:px-3 max-lg:text-button-small"
                  disabled={resend.isPending}
                  onClick={() => sendAgain(invite)}
                >
                  Resend<span className="sr-only"> to {invite.email}</span>
                </Button>
                <Button
                  size={desktop ? "small" : "default"}
                  variant="ghost"
                  className="max-lg:px-3 max-lg:text-button-small"
                  disabled={revoke.isPending}
                  onClick={() => takeBack(invite)}
                >
                  Revoke
                  <span className="sr-only"> the invite to {invite.email}</span>
                </Button>
              </>
            );
            return (
              <li
                key={invite.id}
                className="flex flex-col gap-3 border-t border-border px-3.5 py-3 first:border-t-0 lg:flex-row lg:items-center lg:px-5"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3 lg:items-center">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-dashed border-border-strong text-text-secondary">
                    <Mail aria-hidden className="size-5" />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="truncate text-body-small font-medium text-text-primary">
                      {invite.email}
                    </p>
                    <p className="text-caption text-text-secondary">
                      {role} &nbsp;·&nbsp; {accessText(invite.access)}
                      {desktop && (
                        <>
                          {" "}
                          &nbsp;·&nbsp; Invited by {invite.invitedBy} on{" "}
                          {dates.date(invite.invitedAt)}
                        </>
                      )}
                    </p>
                    {!desktop && (
                      <p className="text-caption text-text-secondary">
                        Invited {dates.shortDate(invite.invitedAt)} by{" "}
                        {invite.invitedBy.split(" ")[0]} &nbsp;·&nbsp; {expires}
                      </p>
                    )}
                  </div>
                </div>
                {desktop && <Badge>{expires}</Badge>}
                {buttons && (
                  <div className="flex gap-2 max-lg:pl-12">{buttons}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

const permissionNames: Record<RolePermission, string> = {
  "products.open": "Sign in to the products they have access to",
  "billing.view": "View plans and invoices",
  "billing.manage": "Change plans and payment method",
  "team.invite": "Invite and remove people",
  "team.roles": "Change roles and product access",
  "security.manage": "Manage security settings",
  "account.own": "Transfer ownership or close the account",
};

function Mark({ granted }: { granted: boolean }) {
  return granted ? (
    <Check aria-hidden className="inline size-5 shrink-0 text-success" />
  ) : (
    <span
      aria-hidden
      className="inline-flex size-5 shrink-0 items-center justify-center align-middle"
    >
      <span className="h-0.5 w-2.5 rounded-full bg-border-strong" />
    </span>
  );
}

function roleUse(team: Team, role: Role) {
  const people = team.members.filter(({ roleId }) => roleId === role.id).length;
  const invited = team.invites.filter(
    ({ roleId }) => roleId === role.id,
  ).length;
  if (people) return people === 1 ? "1 person" : `${people} people`;
  return invited ? `${invited} invited` : "No one yet";
}

function Roles({ team }: { team: Team }) {
  const { can } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const create = () => openDialog({ name: "role" });
  const [roleId, setRoleId] = useState("admin");
  const manage = can("team.roles");
  const createRole = manage && (
    <Button size="small" variant="secondary" onClick={create}>
      <Plus aria-hidden />
      Create role
    </Button>
  );

  if (!desktop) {
    const role = roleOf(team, roleId) ?? team.roles[0];
    if (!role) return null;
    const ordered = [...rolePermissions].sort(
      (a, b) =>
        Number(role.permissions.includes(b)) -
        Number(role.permissions.includes(a)),
    );
    return (
      <Section
        title="Roles and permissions"
        mobileAction={
          manage && (
            <TextButton onClick={create}>
              Create role
              <Plus aria-hidden />
            </TextButton>
          )
        }
        bare
      >
        <div className="-mx-4 overflow-x-auto px-4 py-0.5">
          <ChipGroup
            label="Role"
            value={role.id}
            onValueChange={setRoleId}
            options={team.roles.map(({ id, name }) => ({
              value: id,
              label: name,
            }))}
            className="w-max"
          />
        </div>
        <Card aria-label={`${role.name} permissions`}>
          <div className="flex items-center gap-3 border-b border-border px-3.5 py-3">
            <div className="flex-1">
              <h3 className="text-card-title text-text-primary">{role.name}</h3>
              <p className="text-caption text-text-secondary">
                {role.isCustom ? "Custom role" : "Built-in role"} &nbsp;·&nbsp;{" "}
                {roleUse(team, role)}.{!role.isCustom && " Can’t be edited."}
              </p>
            </div>
            {role.isCustom && manage && (
              <TextButton onClick={() => openDialog({ name: "role", role })}>
                Edit<span className="sr-only"> {role.name}</span>
              </TextButton>
            )}
          </div>
          <ul className="divide-y divide-border">
            {ordered.map((name) => {
              const granted = role.permissions.includes(name);
              return (
                <li
                  key={name}
                  className={`flex items-start gap-2.5 px-3.5 py-2.5 text-body-small ${granted ? "text-text-primary" : "text-text-secondary"}`}
                >
                  <Mark granted={granted} />
                  <span>
                    <span className="sr-only">
                      {granted ? "Can: " : "Can’t: "}
                    </span>
                    {permissionNames[name]}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      </Section>
    );
  }

  return (
    <Section
      title="Roles and permissions"
      subtitle="Built-in roles can’t be edited. Create a custom role to give someone exactly the access they need. Roles inside a product, like Front desk or Coach, are set in that product."
      action={createRole}
      footer="Each account has one owner. Deleting a custom role moves its people to Member, after you confirm."
    >
      <Table>
        <TableHeader>
          <tr>
            <TableHead>Permission</TableHead>
            {team.roles.map((role) => (
              <TableHead
                key={role.id}
                className={cn("text-center", role.isCustom ? "w-37.5" : "w-30")}
              >
                <span className="block text-body-small text-text-primary">
                  {role.name}
                </span>
                <span className="block text-caption font-normal">
                  {role.isCustom ? "Custom" : roleUse(team, role)}
                  {role.isCustom && manage && (
                    <>
                      {" · "}
                      <Menu>
                        <MenuTrigger className="rounded-xs font-medium text-navy hover:underline">
                          Edit<span className="sr-only"> {role.name}</span>
                        </MenuTrigger>
                        <MenuContent>
                          <MenuItem
                            onSelect={() => openDialog({ name: "role", role })}
                          >
                            Edit role
                          </MenuItem>
                          <MenuItem
                            onSelect={() =>
                              openDialog({ name: "role", role, copy: true })
                            }
                          >
                            Duplicate
                          </MenuItem>
                          <MenuItem
                            tone="danger"
                            onSelect={() =>
                              openDialog({ name: "delete-role", role })
                            }
                          >
                            Delete
                          </MenuItem>
                        </MenuContent>
                      </Menu>
                    </>
                  )}
                </span>
              </TableHead>
            ))}
          </tr>
        </TableHeader>
        <tbody>
          {rolePermissions.map((name) => (
            <TableRow key={name}>
              <th
                scope="row"
                className="py-2.5 pr-3 pl-5 text-left text-body-small font-normal text-text-primary"
              >
                {permissionNames[name]}
              </th>
              {team.roles.map((role) => {
                const granted = role.permissions.includes(name);
                return (
                  <TableCell key={role.id} className="py-2.5 text-center">
                    <Mark granted={granted} />
                    <span className="sr-only">{granted ? "Yes" : "No"}</span>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </tbody>
      </Table>
    </Section>
  );
}
