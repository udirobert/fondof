import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyForgeInvocation = vi.hoisted(() => vi.fn());
const checkRateLimit = vi.hoisted(() => vi.fn());

vi.mock("../lib/atlassian-fit.js", () => {
  class FitVerificationError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "FitVerificationError";
    }
  }
  return {
    FitVerificationError,
    bearerToken: (header: string | undefined | null) =>
      /^Bearer\s+(.+)$/i.exec((header ?? "").trim())?.[1]?.trim() ?? "",
    verifyForgeInvocation,
  };
});

vi.mock("../lib/rate-limit.js", () => ({
  checkRateLimit,
  rateLimitHeaders: (result: { limit: number; remaining: number; reset: number }) => ({
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(result.reset),
  }),
}));

import { atlassianRoute } from "./atlassian.js";

const APP_ID = "ari:cloud:ecosystem::app/11111111-2222-3333-4444-555555555555";
const INSTALLATION_ID =
  "ari:cloud:ecosystem::installation/aaaa1111-bbbb-2222-cccc-3333dddd4444";
const ENV = { FONDOF_FORGE_APP_ID: APP_ID };

function post(body: unknown = {}, headers: Record<string, string> = {}) {
  return atlassianRoute.request(
    "/atlassian/compose",
    {
      method: "POST",
      headers: {
        authorization: "Bearer test-fit",
        "content-type": "application/json",
        ...headers,
      },
      body: JSON.stringify(body),
    },
    ENV,
  );
}

describe("POST /atlassian/compose rate limiting", () => {
  beforeEach(() => {
    verifyForgeInvocation.mockReset();
    checkRateLimit.mockReset();
  });

  it("rejects an invalid FIT before consuming a rate-limit bucket", async () => {
    verifyForgeInvocation.mockRejectedValue(new Error("bad token"));

    const res = await post();

    expect(res.status).toBe(401);
    expect(checkRateLimit).not.toHaveBeenCalled();
  });

  it("limits verified traffic per installation instead of client IP", async () => {
    verifyForgeInvocation.mockResolvedValue({
      appId: APP_ID,
      installationId: INSTALLATION_ID,
      cloudId: "cloud-123",
    });
    checkRateLimit.mockResolvedValue({
      ok: true,
      limit: 120,
      remaining: 119,
      reset: 1_900_000_000,
    });

    const res = await post({}, { "CF-Connecting-IP": "203.0.113.9" });

    expect(res.status).toBe(400);
    expect(checkRateLimit).toHaveBeenCalledTimes(1);
    expect(checkRateLimit).toHaveBeenCalledWith(
      `forge-installation:${INSTALLATION_ID}`,
      "atlassian",
    );
    expect(checkRateLimit).not.toHaveBeenCalledWith("203.0.113.9", "atlassian");
    expect(res.headers.get("X-RateLimit-Limit")).toBe("120");
  });

  it("returns 429 when an installation exhausts its budget", async () => {
    verifyForgeInvocation.mockResolvedValue({
      appId: APP_ID,
      installationId: INSTALLATION_ID,
    });
    checkRateLimit.mockResolvedValue({
      ok: false,
      limit: 120,
      remaining: 0,
      reset: 1_900_000_000,
    });

    const res = await post();

    expect(res.status).toBe(429);
    const body = (await res.json()) as { route: string; limit: number };
    expect(body.route).toBe("atlassian");
    expect(body.limit).toBe(120);
  });
});
