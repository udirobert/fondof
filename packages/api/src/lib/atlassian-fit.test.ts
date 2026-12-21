import { describe, expect, it, beforeAll } from "vitest";
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
  type JWTVerifyGetKey,
} from "jose";
import {
  FORGE_FIT_ISSUER,
  FitVerificationError,
  bearerToken,
  verifyForgeInvocation,
} from "./atlassian-fit.js";

const APP_ID = "ari:cloud:ecosystem::app/11111111-2222-3333-4444-555555555555";
const OTHER_APP_ID =
  "ari:cloud:ecosystem::app/99999999-8888-7777-6666-555555555555";
const INSTALLATION_ID =
  "ari:cloud:ecosystem::installation/aaaa1111-bbbb-2222-cccc-3333dddd4444";

let jwks: JWTVerifyGetKey;
let signKey: CryptoKey;

beforeAll(async () => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  signKey = privateKey as unknown as CryptoKey;
  const jwk = await exportJWK(publicKey);
  jwks = createLocalJWKSet({ keys: [{ ...jwk, alg: "RS256", use: "sig" }] });
});

async function fit(
  overrides: {
    audience?: string;
    issuer?: string;
    appId?: string;
    icLabel?: string;
    installationId?: string | null;
  } = {},
): Promise<string> {
  const installationId =
    overrides.installationId === null
      ? undefined
      : (overrides.installationId ?? INSTALLATION_ID);
  const payload: Record<string, unknown> = {
    app: {
      id: overrides.appId ?? APP_ID,
      installationId,
      installation: { id: installationId },
      module: { key: "fondof-skill-panel" },
    },
    context: { cloudId: "d0d52620-3203-4cfa-8db5-f2587155f0dd" },
    principal: "557058:0f0e1b1a-2b3c-4d5e-8f90-123456789abc",
  };
  if (overrides.icLabel) payload.icLabel = overrides.icLabel;

  return new SignJWT(payload)
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(overrides.issuer ?? FORGE_FIT_ISSUER)
    .setAudience(overrides.audience ?? APP_ID)
    .setIssuedAt()
    .setExpirationTime("2m")
    .sign(signKey);
}

describe("verifyForgeInvocation", () => {
  it("accepts a token minted for this app and installation", async () => {
    const claims = await verifyForgeInvocation(await fit(), { appId: APP_ID, jwks });
    expect(claims).toEqual({
      appId: APP_ID,
      installationId: INSTALLATION_ID,
      cloudId: "d0d52620-3203-4cfa-8db5-f2587155f0dd",
      principal: "557058:0f0e1b1a-2b3c-4d5e-8f90-123456789abc",
      moduleKey: "fondof-skill-panel",
    });
  });

  it("rejects a token minted for another app (audience mismatch)", async () => {
    const token = await fit({ audience: OTHER_APP_ID });
    await expect(verifyForgeInvocation(token, { appId: APP_ID, jwks })).rejects.toThrow(
      FitVerificationError,
    );
  });

  it("rejects a token whose app id claim does not match the configured app", async () => {
    const token = await fit({ appId: OTHER_APP_ID });
    await expect(verifyForgeInvocation(token, { appId: APP_ID, jwks })).rejects.toThrow(
      /minted for a different app/,
    );
  });

  it("rejects a foreign issuer", async () => {
    const token = await fit({ issuer: "https://example.com" });
    await expect(verifyForgeInvocation(token, { appId: APP_ID, jwks })).rejects.toThrow(
      FitVerificationError,
    );
  });

  it("rejects an unsigned or tampered token", async () => {
    const token = await fit();
    const tampered = `${token.slice(0, -4)}AAAA`;
    await expect(
      verifyForgeInvocation(tampered, { appId: APP_ID, jwks }),
    ).rejects.toThrow(FitVerificationError);
  });

  it("rejects a token with no installation id", async () => {
    const token = await fit({ installationId: null });
    await expect(verifyForgeInvocation(token, { appId: APP_ID, jwks })).rejects.toThrow(
      /installation id/,
    );
  });

  it("rejects Isolated Cloud tokens instead of using the commercial key set", async () => {
    const token = await fit({ icLabel: "orange" });
    await expect(verifyForgeInvocation(token, { appId: APP_ID, jwks })).rejects.toThrow(
      /Isolated Cloud/,
    );
  });

  it("rejects a malformed icLabel before any key lookup", async () => {
    const token = await fit({ icLabel: "../../evil" });
    await expect(verifyForgeInvocation(token, { appId: APP_ID, jwks })).rejects.toThrow(
      /Malformed icLabel/,
    );
  });

  it("refuses to run without a configured app id", async () => {
    const token = await fit();
    await expect(verifyForgeInvocation(token, { jwks })).rejects.toThrow(
      /FONDOF_FORGE_APP_ID/,
    );
  });

  it("rejects an empty token", async () => {
    await expect(verifyForgeInvocation("", { appId: APP_ID, jwks })).rejects.toThrow(
      /Missing Forge invocation token/,
    );
  });
});

describe("bearerToken", () => {
  it("extracts the token from a bearer header", () => {
    expect(bearerToken("Bearer abc.def.ghi")).toBe("abc.def.ghi");
    expect(bearerToken("  bearer   abc")).toBe("abc");
    expect(bearerToken("Basic abc")).toBe("");
    expect(bearerToken(undefined)).toBe("");
  });
});
