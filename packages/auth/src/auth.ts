import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createCognito, type Tokens } from "./cognito";
import { isMockAuth, requireEnv } from "./env";
import { isSameOrigin, safeReturnPath } from "./request";
import { accountRoles, staffRoles, type StaffRole } from "./roles";
import { seal, unseal } from "./seal";
import { passesTurnstile } from "./turnstile";

export type Session = {
  userId: string;
  email: string;
  name: string;
  /** Empty for customers. */
  staffRoles: StaffRole[];
  /** Sent to the backend by the server. Never pass it to a client component. */
  accessToken: string | null;
  /** The role picked on the mock sign-in screen. */
  mockRole: string | null;
};

/** How the app reaches the invite endpoints. Passed in, so this package does not depend on the API client. */
export type InviteCalls = {
  get: (token: string) => Promise<{
    status: "open" | "expired";
    email: string;
    roleId: string;
  } | null>;
  accept: (
    token: string,
    person: { name: string; email: string; accessToken: string | null },
  ) => Promise<boolean>;
};

type CookieJar = { get(name: string): { value: string } | undefined };

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;
/** Match the refresh token lifetime set on the Cognito app clients. */
const REMEMBER_FOR = 30 * DAY;
const TWO_STEP_WINDOW = 3 * MINUTE;
const SSO_WINDOW = 10 * MINUTE;

const mockSession = z.object({
  email: z.string(),
  name: z.string(),
  role: z.string(),
});
const twoStepState = z.object({
  username: z.string(),
  challenge: z.string(),
  remember: z.boolean(),
});
const ssoState = z.object({
  state: z.string(),
  nonce: z.string(),
  verifier: z.string(),
  next: z.string(),
});

const signInBody = z.object({
  email: z.email().max(320),
  password: z.string().min(1).max(256),
  remember: z.boolean(),
  turnstileToken: z.string().max(4096).optional(),
  mockRole: z.enum(accountRoles).optional(),
});
const inviteBody = z.object({
  token: z.string().min(1).max(512),
  name: z.string().trim().min(1).max(100),
  password: z.string().min(8).max(256),
  agreed: z.literal(true),
  turnstileToken: z.string().max(4096).optional(),
});
const joinBody = inviteBody.pick({ token: true });
const twoStepBody = z.object({ code: z.string().regex(/^\d{6}$/) });

function fail(code: string, status: number) {
  return NextResponse.json({ error: { code } }, { status });
}

async function readJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/**
 * Everything one app needs to sign people in. Tokens live only in httpOnly
 * cookies, so browser JavaScript never sees them.
 */
export function createAuth({
  app,
  publicPaths,
  mockName,
}: {
  app: "account" | "internal";
  /** Paths that work signed out. Each one also covers what is below it. */
  publicPaths: string[];
  /** Who the mock session signs in as, for each role. */
  mockName: (role: string) => string;
}) {
  const isStaffApp = app === "internal";
  const cognito = createCognito(isStaffApp ? "COGNITO_STAFF" : "COGNITO");

  // Browsers only accept __Host- cookies that are Secure and tied to one host.
  const secure = process.env.NODE_ENV === "production";
  const name = (part: string) => `${secure ? "__Host-" : ""}${app}_${part}`;
  const names = {
    access: name("access"),
    id: name("id"),
    /** "p." or "s." in front says persistent or this browser session only. */
    refresh: name("refresh"),
    mock: name("mock"),
    twoStep: name("two_step"),
    sso: name("sso"),
  };
  const options = {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
  } as const;

  function setTokens(
    response: NextResponse,
    tokens: Tokens,
    remember: boolean,
  ) {
    response.cookies.set(names.access, tokens.accessToken, options);
    response.cookies.set(names.id, tokens.idToken, options);
    if (tokens.refreshToken) {
      response.cookies.set(
        names.refresh,
        `${remember ? "p" : "s"}.${tokens.refreshToken}`,
        { ...options, maxAge: remember ? REMEMBER_FOR : undefined },
      );
    }
  }

  function clear(response: NextResponse, which = Object.values(names)) {
    for (const cookie of which) {
      response.cookies.set(cookie, "", { ...options, maxAge: 0 });
    }
  }

  function setMock(
    response: NextResponse,
    email: string,
    role: string,
    remember = false,
    person = mockName(role),
  ) {
    response.cookies.set(
      names.mock,
      seal(names.mock, { email, name: person, role }, REMEMBER_FOR),
      { ...options, maxAge: remember ? REMEMBER_FOR : undefined },
    );
  }

  async function sessionFromTokens(
    tokens: Pick<Tokens, "accessToken" | "idToken">,
  ): Promise<Session | null> {
    const user = await cognito.verify(tokens);
    if (!user) return null;
    const groups = user["cognito:groups"] ?? [];
    const roles = staffRoles.filter((role) => groups.includes(role));
    // Any Google account can reach the SSO page. Only staff groups get in.
    if (isStaffApp && roles.length === 0) return null;
    return {
      userId: user.sub,
      email: user.email,
      name: user.name ?? user.email,
      staffRoles: roles,
      accessToken: tokens.accessToken,
      mockRole: null,
    };
  }

  async function readSession(jar: CookieJar): Promise<Session | null> {
    if (isMockAuth()) {
      const mock = mockSession.safeParse(
        unseal(names.mock, jar.get(names.mock)?.value),
      );
      if (!mock.success) return null;
      const { email, role } = mock.data;
      return {
        userId: "mock-user",
        email,
        name: mock.data.name,
        staffRoles: isStaffApp ? staffRoles.filter((r) => r === role) : [],
        accessToken: null,
        mockRole: role,
      };
    }
    const accessToken = jar.get(names.access)?.value;
    const idToken = jar.get(names.id)?.value;
    if (!accessToken || !idToken) return null;
    return sessionFromTokens({ accessToken, idToken });
  }

  function isPublic(pathname: string) {
    return publicPaths.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );
  }

  function askToSignIn(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    if (pathname.startsWith("/api/")) return fail("unauthenticated", 401);
    const url = new URL("/sign-in", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  /** Guards every page and API route, and refreshes the session when it runs out. */
  async function middleware(request: NextRequest) {
    if (isPublic(request.nextUrl.pathname)) return NextResponse.next();
    if (await readSession(request.cookies)) return NextResponse.next();

    const stored = request.cookies.get(names.refresh)?.value;
    if (!stored || isMockAuth()) return askToSignIn(request);

    let tokens: Tokens | null;
    try {
      tokens = await cognito.refresh(stored.slice(2));
    } catch {
      // Cognito is unreachable. Keep the cookies so the next request can retry.
      return new NextResponse("Service unavailable", {
        status: 503,
        headers: { "retry-after": "5" },
      });
    }
    if (!tokens || !(await sessionFromTokens(tokens))) {
      const response = askToSignIn(request);
      clear(response);
      return response;
    }

    // Hand the new tokens to this request as well as to the browser.
    request.cookies.set(names.access, tokens.accessToken);
    request.cookies.set(names.id, tokens.idToken);
    const response = NextResponse.next({
      request: { headers: new Headers(request.headers) },
    });
    setTokens(response, tokens, stored.startsWith("p."));
    return response;
  }

  /** POST: email and password. Answers "signed-in" or "two-step". */
  async function signIn(request: NextRequest) {
    if (!isSameOrigin(request)) return fail("forbidden", 403);
    const body = signInBody.safeParse(await readJson(request));
    if (!body.success) return fail("credentials", 400);
    const { email, password, remember, turnstileToken, mockRole } = body.data;

    if (!(await passesTurnstile(turnstileToken))) return fail("bot-check", 400);

    if (isMockAuth()) {
      const response = NextResponse.json({ status: "signed-in" });
      setMock(response, email, mockRole ?? "owner", remember);
      return response;
    }

    const result = await cognito.signInWithPassword(email, password);
    if (result.status === "failed") return fail(result.reason, 401);

    const response = NextResponse.json({ status: result.status });
    if (result.status === "signed-in") {
      setTokens(response, result.tokens, remember);
    } else {
      const { username, challenge } = result;
      response.cookies.set(
        names.twoStep,
        seal(names.twoStep, { username, challenge, remember }, TWO_STEP_WINDOW),
        { ...options, maxAge: TWO_STEP_WINDOW },
      );
    }
    return response;
  }

  /** POST: the six-digit code from an authenticator app. */
  async function twoStep(request: NextRequest) {
    if (!isSameOrigin(request)) return fail("forbidden", 403);
    const body = twoStepBody.safeParse(await readJson(request));
    if (!body.success) return fail("code", 400);
    const state = twoStepState.safeParse(
      unseal(names.twoStep, request.cookies.get(names.twoStep)?.value),
    );
    if (!state.success) return fail("expired", 401);

    const { username, challenge, remember } = state.data;
    const result = await cognito.answerTwoStep(
      username,
      challenge,
      body.data.code,
    );
    if (result.status !== "signed-in") {
      return fail(result.status === "failed" ? result.reason : "expired", 401);
    }
    const response = NextResponse.json({ status: "signed-in" });
    setTokens(response, result.tokens, remember);
    clear(response, [names.twoStep]);
    return response;
  }

  /** POST: makes a sign-in from an invite, joins the business and signs in. */
  async function acceptInvite(request: NextRequest, invites: InviteCalls) {
    if (!isSameOrigin(request)) return fail("forbidden", 403);
    const body = inviteBody.safeParse(await readJson(request));
    if (!body.success) return fail("invalid-request", 400);
    const { token, name: person, password, turnstileToken } = body.data;
    if (!(await passesTurnstile(turnstileToken))) return fail("bot-check", 400);

    const invite = await invites.get(token);
    if (invite?.status !== "open") return fail("invite", 410);
    const { email } = invite;

    if (isMockAuth()) {
      if (
        !(await invites.accept(token, {
          name: person,
          email,
          accessToken: null,
        }))
      ) {
        return fail("invite", 410);
      }
      const response = NextResponse.json({ status: "joined" });
      setMock(response, email, invite.roleId, false, person);
      return response;
    }

    const created = await cognito.signUpInvited({
      email,
      name: person,
      password,
      inviteToken: token,
    });
    if (created !== "created") return fail(created, 400);
    const result = await cognito.signInWithPassword(email, password);
    if (result.status !== "signed-in") return fail("unsupported", 401);
    const { accessToken } = result.tokens;
    if (!(await invites.accept(token, { name: person, email, accessToken }))) {
      return fail("invite", 410);
    }
    const response = NextResponse.json({ status: "joined" });
    setTokens(response, result.tokens, false);
    return response;
  }

  /** POST: someone who already has a sign-in joins the business. */
  async function joinWithInvite(request: NextRequest, invites: InviteCalls) {
    if (!isSameOrigin(request)) return fail("forbidden", 403);
    const body = joinBody.safeParse(await readJson(request));
    if (!body.success) return fail("invalid-request", 400);
    const session = await readSession(request.cookies);
    if (!session) return fail("unauthenticated", 401);
    const invite = await invites.get(body.data.token);
    if (invite?.status !== "open") return fail("invite", 410);
    if (invite.email.toLowerCase() !== session.email.toLowerCase()) {
      return fail("other-email", 403);
    }
    if (!(await invites.accept(body.data.token, session))) {
      return fail("invite", 410);
    }
    const response = NextResponse.json({ status: "joined" });
    if (isMockAuth()) {
      setMock(response, session.email, invite.roleId, false, session.name);
    }
    return response;
  }

  const callbackUrl = () =>
    `${requireEnv("NEXT_PUBLIC_INTERNAL_URL")}/api/auth/callback`;

  /** A plain form post, so the page works before its JavaScript loads. */
  async function startSso(request: NextRequest) {
    if (!isSameOrigin(request)) return fail("forbidden", 403);
    const form = await request.formData();
    const email = z.email().safeParse(form.get("email"));
    const next = safeReturnPath(form.get("next")?.toString());
    if (!email.success) return backToSignIn("email", next);

    if (isMockAuth()) {
      const role = z.enum(staffRoles).catch("Owner").parse(form.get("role"));
      const response = redirectTo(next);
      setMock(response, email.data, role);
      return response;
    }

    const sso = {
      state: randomBytes(32).toString("base64url"),
      nonce: randomBytes(32).toString("base64url"),
      verifier: randomBytes(32).toString("base64url"),
      next,
    };
    const url = new URL(
      `https://${requireEnv("COGNITO_DOMAIN")}/oauth2/authorize`,
    );
    // Google Workspace is the only provider on the staff app client, so
    // Cognito goes straight to it.
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: cognito.clientId(),
      redirect_uri: callbackUrl(),
      scope: "openid email profile",
      state: sso.state,
      nonce: sso.nonce,
      code_challenge_method: "S256",
      code_challenge: createHash("sha256")
        .update(sso.verifier)
        .digest("base64url"),
      login_hint: email.data,
    }).toString();
    const response = NextResponse.redirect(url, 303);
    response.cookies.set(names.sso, seal(names.sso, sso, SSO_WINDOW), {
      ...options,
      maxAge: SSO_WINDOW,
    });
    return response;
  }

  /** GET: Cognito sends staff back here with a one-time code. */
  async function ssoCallback(request: NextRequest) {
    const params = request.nextUrl.searchParams;
    const sso = ssoState.safeParse(
      unseal(names.sso, request.cookies.get(names.sso)?.value),
    );
    const code = params.get("code");
    const refuse = (reason: string) => {
      const response = backToSignIn(reason);
      clear(response);
      return response;
    };
    if (!sso.success || !code || params.get("state") !== sso.data.state) {
      return refuse("sso");
    }
    const tokens = await cognito.exchangeCode(
      code,
      sso.data.verifier,
      callbackUrl(),
    );
    if (!tokens) return refuse("sso");
    const user = await cognito.verify(tokens);
    if (!user || user.nonce !== sso.data.nonce) return refuse("sso");
    if (!(await sessionFromTokens(tokens))) return refuse("not-staff");

    const response = redirectTo(sso.data.next);
    setTokens(response, tokens, false);
    clear(response, [names.sso]);
    return response;
  }

  // Relative, because behind the load balancer request.url is not the public
  // address.
  function redirectTo(path: string) {
    return new NextResponse(null, { status: 303, headers: { location: path } });
  }

  function backToSignIn(error: string, next = "/") {
    const query = new URLSearchParams({ error });
    if (next !== "/") query.set("next", next);
    return redirectTo(`/sign-in?${query}`);
  }

  /** POST: ends the session here and in Cognito. Answers where to go next. */
  async function signOut(request: NextRequest) {
    if (!isSameOrigin(request)) return fail("forbidden", 403);
    let redirectUrl = "/sign-in";
    if (!isMockAuth()) {
      const stored = request.cookies.get(names.refresh)?.value;
      if (stored) {
        // Signing out must still work here when Cognito is down.
        await cognito.revoke(stored.slice(2)).catch(() => undefined);
      }
      if (isStaffApp) {
        redirectUrl = `https://${requireEnv("COGNITO_DOMAIN")}/logout?${new URLSearchParams(
          {
            client_id: cognito.clientId(),
            logout_uri: `${requireEnv("NEXT_PUBLIC_INTERNAL_URL")}/sign-in`,
          },
        )}`;
      }
    }
    const response = NextResponse.json({ redirectTo: redirectUrl });
    clear(response);
    return response;
  }

  return {
    middleware,
    signIn,
    twoStep,
    startSso,
    ssoCallback,
    signOut,
    acceptInvite,
    joinWithInvite,
    /** For route handlers. */
    readSession: (request: NextRequest) => readSession(request.cookies),
    /** For server components. */
    getSession: async () => readSession(await cookies()),
  };
}
