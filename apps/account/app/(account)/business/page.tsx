import type { Metadata } from "next";
import { PageGuard } from "@/components/contacts";
import { BusinessPage } from "./business";

export const metadata: Metadata = { title: "Business details" };

export default function Page() {
  return (
    <PageGuard page="/business">
      <BusinessPage />
    </PageGuard>
  );
}
