"use client";

import type { Location, Member, Role } from "@linnium/api-client/account";
import { Dialog } from "@linnium/ui";
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CancelPlanDialog, CardDialog, ChangePlanDialog } from "./billing";
import {
  BillingDetailsDialog,
  CloseAccountDialog,
  ProfileDialog,
  RegionDialog,
  TransferDialog,
} from "./business";
import { LocationDialog } from "./location";
import { RequireTwoStepDialog, SignOutOthersDialog } from "./security";
import {
  DeleteRoleDialog,
  InviteDialog,
  MemberAccessDialog,
  RemoveMemberDialog,
  RoleDialog,
} from "./team";

/** Every dialog that more than one page or menu can open. */
export type DialogRequest =
  | { name: "change-plan"; planId?: string }
  | { name: "cancel-plan" }
  | { name: "card"; use: "default" | "backup"; isFirst?: boolean }
  | { name: "invite" }
  | { name: "role"; role?: Role; copy?: boolean }
  | { name: "delete-role"; role: Role }
  | { name: "member-access"; member: Member }
  | { name: "remove-member"; member: Member }
  | { name: "transfer"; memberId?: string }
  | { name: "close-account" }
  | { name: "profile" }
  | { name: "billing-details"; focus?: "taxId" }
  | { name: "region" }
  | { name: "location"; location?: Location }
  | { name: "require-two-step" }
  | { name: "sign-out-others" };

const Context = createContext<((request: DialogRequest) => void) | null>(null);

/** Returns a function that opens one of the shared dialogs. */
export function useOpenDialog() {
  const open = useContext(Context);
  if (!open) throw new Error("useOpenDialog needs <DialogsProvider> above it.");
  return open;
}

function renderDialog(request: DialogRequest, close: () => void) {
  switch (request.name) {
    case "change-plan":
      return <ChangePlanDialog planId={request.planId} close={close} />;
    case "cancel-plan":
      return <CancelPlanDialog close={close} />;
    case "card":
      return (
        <CardDialog use={request.use} isFirst={request.isFirst} close={close} />
      );
    case "invite":
      return <InviteDialog close={close} />;
    case "role":
      return (
        <RoleDialog role={request.role} copy={request.copy} close={close} />
      );
    case "delete-role":
      return <DeleteRoleDialog role={request.role} close={close} />;
    case "member-access":
      return <MemberAccessDialog member={request.member} close={close} />;
    case "remove-member":
      return <RemoveMemberDialog member={request.member} close={close} />;
    case "transfer":
      return <TransferDialog memberId={request.memberId} close={close} />;
    case "close-account":
      return <CloseAccountDialog />;
    case "profile":
      return <ProfileDialog close={close} />;
    case "billing-details":
      return <BillingDetailsDialog focus={request.focus} close={close} />;
    case "region":
      return <RegionDialog close={close} />;
    case "location":
      return <LocationDialog location={request.location} close={close} />;
    case "require-two-step":
      return <RequireTwoStepDialog close={close} />;
    case "sign-out-others":
      return <SignOutOthersDialog close={close} />;
  }
}

export function DialogsProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<DialogRequest | null>(null);
  // A closing menu gives focus back to its button in a timer of its own, which
  // starts after this one. Two turns let that happen first, so the dialog can
  // return focus to the same button.
  const open = useMemo(
    () => (next: DialogRequest) => {
      window.setTimeout(() => window.setTimeout(() => setRequest(next)));
    },
    [],
  );
  const close = () => setRequest(null);
  return (
    <Context value={open}>
      {children}
      <Dialog open={!!request} onOpenChange={(next) => !next && close()}>
        {request && renderDialog(request, close)}
      </Dialog>
    </Context>
  );
}
