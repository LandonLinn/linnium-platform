import type { Metadata } from "next";
import { PageGuard } from "@/components/contacts";
import { Billing } from "./billing";

export const metadata: Metadata = { title: "Billing" };

export default function Page() {
  return (
    <PageGuard page="/billing">
      <Billing />
    </PageGuard>
  );
}
