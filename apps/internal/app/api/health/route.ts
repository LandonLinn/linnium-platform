// Load balancer health check. Stays public and does no other work.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok" });
}
