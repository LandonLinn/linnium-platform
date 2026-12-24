import {
  CognitoIdentityProviderClient,
  GetTokensFromRefreshTokenCommand,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
  RevokeTokenCommand,
  type AuthenticationResultType,
} from "@aws-sdk/client-cognito-identity-provider";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { createHmac } from "node:crypto";
import { z } from "zod";
import { requireEnv } from "./env";

export type Tokens = {
  accessToken: string;
  idToken: string;
  /** Missing when Cognito keeps the old one after a refresh. */
  refreshToken?: string;
};

export type SignInResult =
  | { status: "signed-in"; tokens: Tokens }
  | { status: "two-step"; username: string; challenge: string }
  | { status: "failed"; reason: FailureReason };

export type FailureReason =
  /** Wrong email or password. We never say which. */
  | "credentials"
  /** Wrong code. They can try again. */
  | "code"
  /** The two-step window closed. They start over. */
  | "expired"
  | "too-many-attempts"
  /** Cognito asked for a step that has no designed screen yet. */
  | "unsupported";

function failureFrom(error: unknown): FailureReason {
  switch (error instanceof Error ? error.name : "") {
    case "NotAuthorizedException":
    case "UserNotFoundException":
    case "InvalidParameterException":
      return "credentials";
    case "CodeMismatchException":
      return "code";
    case "ExpiredCodeException":
      return "expired";
    case "TooManyRequestsException":
    case "LimitExceededException":
    case "TooManyFailedAttemptsException":
      return "too-many-attempts";
    case "PasswordResetRequiredException":
    case "UserNotConfirmedException":
      return "unsupported";
    default:
      throw error;
  }
}

function toTokens(result: AuthenticationResultType | undefined) {
  if (!result?.AccessToken || !result.IdToken) return null;
  return {
    accessToken: result.AccessToken,
    idToken: result.IdToken,
    refreshToken: result.RefreshToken,
  } satisfies Tokens;
}

const claims = z.object({
  sub: z.string(),
  email: z.string(),
  name: z.string().optional(),
  nonce: z.string().optional(),
  "cognito:groups": z.array(z.string()).optional(),
});

export type CognitoClient = ReturnType<typeof createCognito>;

/** `envPrefix` picks the app client: customers and staff have separate ones. */
export function createCognito(envPrefix: "COGNITO" | "COGNITO_STAFF") {
  const clientId = () => requireEnv(`${envPrefix}_CLIENT_ID`);
  const clientSecret = () => requireEnv(`${envPrefix}_CLIENT_SECRET`);

  let client: CognitoIdentityProviderClient | undefined;
  const cognito = () =>
    (client ??= new CognitoIdentityProviderClient({
      region: requireEnv("COGNITO_REGION"),
    }));

  // Verifiers cache Cognito's public keys, so keep one of each.
  let verifiers: ReturnType<typeof createVerifiers> | undefined;
  const createVerifiers = () => {
    const shared = {
      userPoolId: requireEnv("COGNITO_USER_POOL_ID"),
      clientId: clientId(),
    };
    return {
      access: CognitoJwtVerifier.create({ ...shared, tokenUse: "access" }),
      id: CognitoJwtVerifier.create({ ...shared, tokenUse: "id" }),
    };
  };

  const secretHash = (username: string) =>
    createHmac("sha256", clientSecret())
      .update(username + clientId())
      .digest("base64");

  async function tokenEndpoint(body: Record<string, string>) {
    const response = await fetch(
      `https://${requireEnv("COGNITO_DOMAIN")}/oauth2/token`,
      {
        method: "POST",
        headers: {
          authorization: `Basic ${Buffer.from(`${clientId()}:${clientSecret()}`).toString("base64")}`,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams(body),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
    return response.ok ? ((await response.json()) as unknown) : null;
  }

  return {
    clientId,

    async signInWithPassword(
      email: string,
      password: string,
    ): Promise<SignInResult> {
      try {
        const result = await cognito().send(
          new InitiateAuthCommand({
            AuthFlow: "USER_PASSWORD_AUTH",
            ClientId: clientId(),
            AuthParameters: {
              USERNAME: email,
              PASSWORD: password,
              SECRET_HASH: secretHash(email),
            },
          }),
        );
        const tokens = toTokens(result.AuthenticationResult);
        if (tokens) return { status: "signed-in", tokens };
        if (result.ChallengeName === "SOFTWARE_TOKEN_MFA" && result.Session) {
          return {
            status: "two-step",
            username: result.ChallengeParameters?.USER_ID_FOR_SRP ?? email,
            challenge: result.Session,
          };
        }
        return { status: "failed", reason: "unsupported" };
      } catch (error) {
        return { status: "failed", reason: failureFrom(error) };
      }
    },

    async answerTwoStep(
      username: string,
      challenge: string,
      code: string,
    ): Promise<SignInResult> {
      try {
        const result = await cognito().send(
          new RespondToAuthChallengeCommand({
            ChallengeName: "SOFTWARE_TOKEN_MFA",
            ClientId: clientId(),
            Session: challenge,
            ChallengeResponses: {
              USERNAME: username,
              SOFTWARE_TOKEN_MFA_CODE: code,
              SECRET_HASH: secretHash(username),
            },
          }),
        );
        const tokens = toTokens(result.AuthenticationResult);
        return tokens
          ? { status: "signed-in", tokens }
          : { status: "failed", reason: "unsupported" };
      } catch (error) {
        const reason = failureFrom(error);
        // At this step "not authorized" means the challenge ran out.
        return {
          status: "failed",
          reason: reason === "credentials" ? "expired" : reason,
        };
      }
    },

    /** Null when the refresh token is no longer good. Throws on an outage. */
    async refresh(refreshToken: string): Promise<Tokens | null> {
      try {
        const result = await cognito().send(
          new GetTokensFromRefreshTokenCommand({
            RefreshToken: refreshToken,
            ClientId: clientId(),
            ClientSecret: clientSecret(),
          }),
        );
        return toTokens(result.AuthenticationResult);
      } catch (error) {
        const name = error instanceof Error ? error.name : "";
        if (
          name === "NotAuthorizedException" ||
          name === "RefreshTokenReuseException" ||
          name === "UserNotFoundException"
        ) {
          return null;
        }
        throw error;
      }
    },

    async revoke(refreshToken: string) {
      await cognito().send(
        new RevokeTokenCommand({
          Token: refreshToken,
          ClientId: clientId(),
          ClientSecret: clientSecret(),
        }),
      );
    },

    /** Checks both signatures and expiry. Null when either is not valid. */
    async verify(tokens: Pick<Tokens, "accessToken" | "idToken">) {
      verifiers ??= createVerifiers();
      try {
        const [access, id] = await Promise.all([
          verifiers.access.verify(tokens.accessToken),
          verifiers.id.verify(tokens.idToken),
        ]);
        return access.sub === id.sub ? claims.parse(id) : null;
      } catch {
        return null;
      }
    },

    async exchangeCode(
      code: string,
      codeVerifier: string,
      redirectUri: string,
    ): Promise<Tokens | null> {
      const body = z
        .object({
          access_token: z.string(),
          id_token: z.string(),
          refresh_token: z.string(),
        })
        .safeParse(
          await tokenEndpoint({
            grant_type: "authorization_code",
            client_id: clientId(),
            code,
            code_verifier: codeVerifier,
            redirect_uri: redirectUri,
          }),
        );
      return body.success
        ? {
            accessToken: body.data.access_token,
            idToken: body.data.id_token,
            refreshToken: body.data.refresh_token,
          }
        : null;
    },
  };
}
