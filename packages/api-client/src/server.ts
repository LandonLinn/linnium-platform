import type { Session } from "@linnium/auth/server";
import { isSameOrigin } from "@linnium/auth/server";
import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";

export type MockContext = {
  session: Session;
  /** Values for the ":name" parts of the path. */
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
  /** From the `mock-scenario` cookie: a state to show on every screen. */
  scenario: string | null;
};

/** Keys look like "GET /businesses/:businessId". */
export type MockRoutes = Record<
  string,
  (context: MockContext) => unknown | Response
>;

export function apiError(code: string, status: number) {
  return Response.json(
    { error: { code } },
    { status, headers: { "x-request-id": `req_${randomUUID().slice(0, 8)}` } },
  );
}

function matchRoute(routes: MockRoutes, method: string, segments: string[]) {
  for (const [route, handler] of Object.entries(routes)) {
    const [routeMethod, pattern = ""] = route.split(" ");
    const parts = pattern.split("/").slice(1);
    if (routeMethod !== method || parts.length !== segments.length) continue;
    const params: Record<string, string> = {};
    const matches = parts.every((part, index) => {
      const segment = segments[index] ?? "";
      if (!part.startsWith(":")) return part === segment;
      params[part.slice(1)] = segment;
      return true;
    });
    if (matches) return { handler, params };
  }
  return null;
}

const passThroughHeaders = [
  "content-type",
  "content-disposition",
  "x-request-id",
  "retry-after",
];

/**
 * The one route between the browser and the backend. It reads the session
 * cookie and adds the access token. With API_MODE=mock it answers from
 * fixtures instead.
 */
export function createApiRoute({
  readSession,
  mockRoutes,
}: {
  readSession: (request: NextRequest) => Promise<Session | null>;
  mockRoutes: MockRoutes;
}) {
  return async function handle(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> },
  ): Promise<Response> {
    if (request.method !== "GET" && !isSameOrigin(request)) {
      return apiError("forbidden", 403);
    }
    const session = await readSession(request);
    if (!session) return apiError("unauthenticated", 401);

    const { path } = await params;
    const segments = path.map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return "..";
      }
    });
    // Nothing that could step outside the API's own paths.
    if (segments.some((s) => s === "." || s === ".." || /[/\\]/.test(s))) {
      return apiError("not-found", 404);
    }

    if (process.env.API_MODE === "mock") {
      const match = matchRoute(mockRoutes, request.method, segments);
      if (!match) return apiError("not-found", 404);
      const result = await match.handler({
        session,
        params: match.params,
        query: request.nextUrl.searchParams,
        body:
          request.method === "GET"
            ? undefined
            : await request.json().catch(() => undefined),
        scenario: request.cookies.get("mock-scenario")?.value ?? null,
      });
      return result instanceof Response
        ? result
        : Response.json(result ?? null);
    }

    const baseUrl = process.env.API_BASE_URL;
    if (!baseUrl) throw new Error("API_BASE_URL is not set.");
    if (!session.accessToken) return apiError("unauthenticated", 401);

    const url = `${baseUrl.replace(/\/$/, "")}/${segments
      .map(encodeURIComponent)
      .join("/")}${request.nextUrl.search}`;
    try {
      const upstream = await fetch(url, {
        method: request.method,
        headers: {
          authorization: `Bearer ${session.accessToken}`,
          accept: request.headers.get("accept") ?? "application/json",
          ...(request.method === "GET"
            ? {}
            : { "content-type": "application/json" }),
        },
        body: request.method === "GET" ? undefined : await request.text(),
        cache: "no-store",
        redirect: "manual",
        signal: AbortSignal.timeout(30_000),
      });
      const headers = new Headers({ "cache-control": "private, no-store" });
      for (const header of passThroughHeaders) {
        const value = upstream.headers.get(header);
        if (value) headers.set(header, value);
      }
      return new Response(upstream.body, { status: upstream.status, headers });
    } catch {
      return apiError("backend-unreachable", 502);
    }
  };
}
