/**
 * Atlassian entry point (Forge Remote).
 *
 * The Forge app reads a Confluence page with its own app permissions and sends
 * the *text* here, so this Worker never needs to reach a private wiki and the
 * existing SSRF-guarded URL fetch stays untouched.
 *
 * Trust model: the caller is not a browser and has no session. It is
 * authenticated by the Forge Invocation Token, and the app id is checked
 * against FONDOF_FORGE_APP_ID. Generated skills stay private to the tenant;
 * this route never publishes to the public skill pool.
 */

import { Hono } from "hono";
import type { Env } from "../index.js";
import {
  FitVerificationError,
  bearerToken,
  verifyForgeInvocation,
  type ForgeFitClaims,
} from "../lib/atlassian-fit.js";
import {
  MAX_DOCUMENT_CHARS,
  MIN_DOCUMENT_CHARS,
  runDocumentPipeline,
} from "./ingest.js";
import { rankIdeasForRepo, type IdeaLike } from "./compose.js";
import { forgeSkillCore } from "./forge.js";
import { resolveRepoContext } from "../lib/repo-context.js";
import { checkRateLimit, rateLimitHeaders } from "../lib/rate-limit.js";

export const atlassianRoute = new Hono<{ Bindings: Env }>();

interface AtlassianComposeBody {
  /** The Confluence page, already fetched and flattened by the Forge app. */
  document?: {
    title?: string;
    text?: string;
    /** Canonical page URL used for provenance and citations. */
    sourceUrl?: string;
  };
  /** Target repository, e.g. "owner/name". */
  repo?: string;
  /** Up to 6 ideas to forge from. Defaults to 2. */
  topShards?: number;
  /** Jira work item this skill is being generated for (provenance only). */
  issueKey?: string;
}

/** Validation kept separate so the route stays readable and testable. */
export function validateDocument(document: AtlassianComposeBody["document"]):
  | { ok: true; title: string; text: string; sourceUrl?: string }
  | { ok: false; status: 400; error: string } {
  const text = typeof document?.text === "string" ? document.text.trim() : "";
  if (!text) {
    return { ok: false, status: 400, error: "document.text is required" };
  }
  if (text.length < MIN_DOCUMENT_CHARS) {
    return {
      ok: false,
      status: 400,
      error: `document.text must be at least ${MIN_DOCUMENT_CHARS} characters`,
    };
  }
  if (text.length > MAX_DOCUMENT_CHARS) {
    return {
      ok: false,
      status: 400,
      error: `document.text exceeds ${MAX_DOCUMENT_CHARS} characters`,
    };
  }
  const title = (document?.title ?? "").trim().slice(0, 120) || "Confluence page";

  const rawSourceUrl = (document?.sourceUrl ?? "").trim();
  let sourceUrl: string | undefined;
  if (rawSourceUrl) {
    try {
      const parsed = new URL(rawSourceUrl);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        sourceUrl = parsed.toString();
      }
    } catch {
      // Ignore an unusable provenance URL rather than failing the generation.
    }
  }

  return { ok: true, title, text, sourceUrl };
}

atlassianRoute.post("/atlassian/compose", async (c) => {
  let fit: ForgeFitClaims;
  try {
    fit = await verifyForgeInvocation(bearerToken(c.req.header("authorization")), {
      appId: c.env.FONDOF_FORGE_APP_ID,
    });
  } catch (error) {
    const message =
      error instanceof FitVerificationError ? error.message : "verification failed";
    return c.json({ error: "Forge invocation rejected", detail: message }, 401);
  }

  // Forge Remote is server-to-server: all tenants can share Atlassian egress
  // IPs, so the public IP limiter is the wrong identity here. Count verified
  // traffic per installation after FIT validation, leaving unauthenticated
  // callers rejected above without touching the limiter.
  const rate = await checkRateLimit(
    `forge-installation:${fit.installationId}`,
    "atlassian",
  );
  for (const [key, value] of Object.entries(rateLimitHeaders(rate))) {
    c.header(key, value);
  }
  if (!rate.ok) {
    return c.json(
      {
        error: "Rate limit exceeded — try again later.",
        route: "atlassian",
        limit: rate.limit,
        reset: rate.reset,
      },
      429,
    );
  }

  let body: AtlassianComposeBody;
  try {
    body = await c.req.json<AtlassianComposeBody>();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const document = validateDocument(body.document);
  if (!document.ok) {
    return c.json({ error: document.error }, document.status);
  }

  try {
    const ingest = await runDocumentPipeline(
      {
        title: document.title,
        text: document.text,
        sourceUrl: document.sourceUrl,
      },
      c.env,
      () => {},
    );

    if (!ingest.ideas.length) {
      return c.json(
        {
          error:
            "No actionable ideas could be extracted from this page. Try a page that states a practice, standard, or lesson.",
        },
        422,
      );
    }

    const repo = await resolveRepoContext(body.repo, c.env.SESSIONS);
    const topN = Math.min(Math.max(Math.floor(body.topShards ?? 2) || 2, 1), 6);
    const topShards = rankIdeasForRepo(ingest.ideas, repo).slice(0, topN);

    const { payload } = await forgeSkillCore(c.env, {
      ideas: topShards.map((idea: IdeaLike & { sourceUrl: string }) => ({
        title: idea.title,
        description: idea.description,
        sourceUrl: idea.sourceUrl,
        sourceHash: ingest.sourceHash,
        domains: idea.domain,
        applicability: idea.applicability,
        patternType: idea.patternType,
      })),
      repo:
        repo && {
          name: repo.name,
          frameworks: repo.frameworks,
          languages: repo.languages,
        },
      // Tenant-scoped artifact: never a public skill-pool record.
      private: true,
    });

    return c.json({
      title: payload.title,
      markdown: payload.markdown,
      skillHash: payload.skillHash,
      fittedTo: payload.fittedTo,
      sourceUrl: document.sourceUrl ?? null,
      sourceTitle: document.title,
      contentType: "confluence",
      ideas: topShards.map((idea: IdeaLike) => ({
        title: idea.title,
        description: idea.description,
        patternType: idea.patternType,
      })),
      repo: repo ?? null,
      issueKey: body.issueKey ?? null,
      private: true,
      // Provenance for the Forge app's own records; no browser session here.
      installationId: fit.installationId,
      cloudId: fit.cloudId ?? null,
      providers: ingest.providers,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return c.json({ error: message }, 500);
  }
});
