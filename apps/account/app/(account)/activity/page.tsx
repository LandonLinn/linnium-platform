import { activityAreas } from "@linnium/api-client/account";
import type { Metadata } from "next";
import { Activity } from "./activity";

export const metadata: Metadata = { title: "Activity" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ area?: string | string[] }>;
}) {
  const { area } = await searchParams;
  const initialArea = activityAreas.find((name) => name === area);
  // The key starts the filters over when a link changes the area.
  return <Activity key={initialArea} initialArea={initialArea} />;
}
