import type { Metadata } from "next";
import { PageGuard } from "@/components/contacts";
import { Locations } from "./locations";

export const metadata: Metadata = { title: "Locations" };

export default function Page() {
  return (
    <PageGuard page="/locations">
      <Locations />
    </PageGuard>
  );
}
