import type { z } from "zod";

/** A failed call. `requestId` is what people share with support. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly requestId?: string,
  ) {
    super(`API request failed: ${status} ${code}`);
    this.name = "ApiError";
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

/**
 * Calls this app's own /api route, which adds the access token on the server.
 * The answer is checked against the schema, so a backend change fails loudly
 * here instead of quietly in a screen.
 */
export async function request<T extends z.ZodType>(
  path: `/${string}`,
  schema: T,
  { method = "GET", body, signal }: RequestOptions = {},
): Promise<z.output<T>> {
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    headers:
      body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const requestId = response.headers.get("x-request-id") ?? undefined;
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const code = (data as { error?: { code?: unknown } } | null)?.error?.code;
    throw new ApiError(
      response.status,
      typeof code === "string" ? code : "unknown",
      requestId,
    );
  }
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`Unexpected answer from ${method} ${path}`, result.error);
    throw new ApiError(response.status, "unexpected-response", requestId);
  }
  return result.data;
}
