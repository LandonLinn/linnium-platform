import type { Metadata } from "next";
import { PageGuard } from "@/components/contacts";
import { InvoicePage } from "./invoice";

export const metadata: Metadata = { title: "Invoice" };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <PageGuard page="/billing">
      <InvoicePage id={decodeURIComponent((await params).id)} />
    </PageGuard>
  );
}
