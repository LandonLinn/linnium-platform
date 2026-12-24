import type { Metadata } from "next";
import { PageGuard } from "@/components/contacts";
import { TeamPage } from "./team";

export const metadata: Metadata = { title: "Team" };

export default function Page() {
  return (
    <PageGuard page="/team">
      <TeamPage />
    </PageGuard>
  );
}
