/**
 * Forge Invocation Token (FIT) verification for the Atlassian entry point.
 *
 * Every request Forge Remote makes to this Worker carries a FIT as a bearer
 * token. Atlassian requires remote backends to verify it against Atlassian's
 * published JWKS, and to check the token's app id against a *trusted* value
 * (our own env var) rather than trusting the token.
 *
 * Deliberate limits:
 * - Commercial cloud only. Isolated Cloud uses a different JWKS host and we
 *   reject `icLabel` tokens instead of silently verifying against the
 *   commercial keys.
 * - The JWKS is fetched lazily and cached by jose; a key rotation is picked up
 *   without a redeploy.
 */

import {
  createRemoteJWKSet,
  decodeJwt,
  jwtVerify,
  type JWTVerifyGetKey,
  type JWTPayload,
} from "jose";

export const FORGE_FIT_ISSUER = "forge/invocation-token";
export const FORGE_FIT_JWKS_URL =
  "https://forge.cdn.prod.atlassian-dev.net/.well-known/jwks.json";

/** Atlassian's documented guard before an icLabel is used to build a URL. */
const IC_LABEL_RE = /^[a-z0-9_-]{1,50}$/;

export class FitVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FitVerificationError";
  }
}

export interface ForgeFitClaims {
  /** The app id the token was minted for, already checked against our config. */
  appId: string;
  /** Stable per-installation key. Use this for anything tenant-scoped. */
  installationId: string;
  cloudId?: string;
  /** Account id of the invoking user, for UI-module invocations. */
  principal?: string;
  /** Module that issued the invocation, e.g. `jira:issuePanel`. */
  moduleKey?: string;
}

interface FitPayload extends JWTPayload {
  app?: {
    id?: string;
    installationId?: string;
    installation?: { id?: string };
    module?: { key?: string };
  };
  context?: { cloudId?: string };
  principal?: string;
  icLabel?: string;
}

let remoteJwks: JWTVerifyGetKey | undefined;

function defaultJwks(): JWTVerifyGetKey {
  remoteJwks ??= createRemoteJWKSet(new URL(FORGE_FIT_JWKS_URL));
  return remoteJwks;
}

/** Pull the FIT out of an Authorization header without trusting its contents. */
export function bearerToken(header: string | undefined | null): string {
  const match = /^Bearer\s+(.+)$/i.exec((header ?? "").trim());
  return match?.[1]?.trim() ?? "";
}

/**
 * Verify a FIT and return the claims we rely on.
 *
 * `jwks` is injectable so tests (and future Isolated Cloud support) can supply
 * a key set without reaching Atlassian's CDN.
 */
export async function verifyForgeInvocation(
  token: string,
  options: { appId?: string; jwks?: JWTVerifyGetKey } = {},
): Promise<ForgeFitClaims> {
  if (!token) throw new FitVerificationError("Missing Forge invocation token");

  const appId = options.appId?.trim();
  if (!appId) {
    throw new FitVerificationError(
      "FONDOF_FORGE_APP_ID is not configured; refusing unverifiable Forge traffic",
    );
  }

  // Check icLabel before any JWKS lookup: it decides which key set to use, and
  // an unvalidated value here would be a URL-injection vector.
  const unverified = decodeJwt(token) as FitPayload;
  if (typeof unverified.icLabel === "string") {
    if (!IC_LABEL_RE.test(unverified.icLabel)) {
      throw new FitVerificationError("Malformed icLabel claim");
    }
    throw new FitVerificationError(
      "Isolated Cloud invocations are not supported by this deployment",
    );
  }

  let payload: FitPayload;
  try {
    const verified = await jwtVerify(token, options.jwks ?? defaultJwks(), {
      issuer: FORGE_FIT_ISSUER,
      audience: appId,
      algorithms: ["RS256"],
      clockTolerance: 60,
    });
    payload = verified.payload as FitPayload;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "verification failed";
    throw new FitVerificationError(`Forge invocation token rejected: ${detail}`);
  }

  const tokenAppId = payload.app?.id;
  if (tokenAppId !== appId) {
    throw new FitVerificationError(
      "Forge invocation token was minted for a different app",
    );
  }

  const installationId =
    payload.app?.installationId ?? payload.app?.installation?.id;
  if (!installationId) {
    throw new FitVerificationError("Forge invocation token has no installation id");
  }

  return {
    appId,
    installationId,
    cloudId: payload.context?.cloudId,
    principal: payload.principal,
    moduleKey: payload.app?.module?.key,
  };
}
