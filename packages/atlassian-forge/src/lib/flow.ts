/**
 * Business logic shared by the Jira panel resolvers and the Rovo actions.
 *
 * Both surfaces must do exactly the same thing — read the page, forge the
 * skill with the app's own permissions, write back to Confluence, comment on
 * the issue — so the logic lives here once rather than being duplicated into
 * the action handlers.
 */

import API, { invokeRemote, route } from "@forge/api";
import { kvs } from "@forge/kvs";
import {
  isConfluencePageUrl,
  normalizePageUrl,
  parseConfluencePageId,
  storageToText,
} from "./confluence";
import { skillCommentAdf } from "./markdown";
import { skillPageStorage } from "./skill-page";
import type { RemoteComposeResponse, SkillArtifact } from "./types";

const REMOTE_KEY = "fondof-api";
const COMPOSE_PATH = "/api/atlassian/compose";

const skillKey = (issueKey: string) => `skill:${issueKey}`;

export async function loadArtifact(issueKey: string): Promise<SkillArtifact | null> {
  return (await kvs.get<SkillArtifact>(skillKey(issueKey))) ?? null;
}

export async function saveArtifact(artifact: SkillArtifact): Promise<void> {
  await kvs.set(skillKey(artifact.issueKey), artifact);
}

interface ConfluencePage {
  id: string;
  title: string;
  body?: { storage?: { value?: string } };
  _links?: { base?: string; webui?: string };
}

export async function readConfluencePage(
  pageId: string,
): Promise<{ title: string; text: string }> {
  const response = await API.asApp().requestConfluence(
    route`/wiki/api/v2/pages/${pageId}?body-format=storage`,
  );

  if (!response.ok) {
    throw new Error(
      `Confluence page ${pageId} could not be read (HTTP ${response.status}). Check that the app can see this page.`,
    );
  }

  const page = (await response.json()) as ConfluencePage;
  const text = storageToText(page.body?.storage?.value);
  if (!text) {
    throw new Error(
      `Confluence page ${pageId} has no readable body. The page may be empty or use only embedded macros.`,
    );
  }

  return { title: page.title || `Page ${pageId}`, text };
}

/**
 * Turn operator/agent input into a page id plus a canonical link.
 *
 * The id is what we actually read with; the link is only ever used for display
 * and for the fallback URL on the published skill page.
 */
export function parsePageInput(pageInput: string): { pageId: string; sourceUrl?: string } {
  const pageId = parseConfluencePageId(pageInput);
  if (!pageId) {
    throw new Error(
      "That link does not contain a page id. Open the page and copy its full URL (…/pages/123456/Title).",
    );
  }
  if (!isConfluencePageUrl(pageInput)) {
    throw new Error("That is not a Confluence page URL in this site");
  }
  return { pageId, sourceUrl: normalizePageUrl(pageInput) ?? undefined };
}

async function callCompose(input: {
  document: { title: string; text: string; sourceUrl?: string };
  repo?: string;
  issueKey: string;
}): Promise<RemoteComposeResponse> {
  // invokeRemote's body is a string | ArrayBuffer | URLSearchParams — never a
  // plain object — so the payload is serialized here and typed as JSON.
  const response = await invokeRemote(REMOTE_KEY, {
    method: "POST",
    path: COMPOSE_PATH,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      document: input.document,
      repo: input.repo,
      issueKey: input.issueKey,
      topShards: 2,
    }),
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const problem = (await response.json()) as { error?: string; detail?: string };
      detail = [problem.error, problem.detail].filter(Boolean).join(" — ") || detail;
    } catch {
      // Keep the status code when the body is not JSON.
    }
    throw new Error(`fondof could not forge this skill: ${detail}`);
  }

  return (await response.json()) as RemoteComposeResponse;
}

async function resolveSpaceId(spaceKey: string): Promise<string> {
  const response = await API.asApp().requestConfluence(
    route`/wiki/api/v2/spaces?keys=${spaceKey}`,
  );
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Confluence space ${spaceKey} could not be resolved (HTTP ${response.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`,
    );
  }
  const spaces = (await response.json()) as {
    results?: Array<{ id?: string | number; key?: string }>;
  };
  const space = spaces.results?.find(
    (candidate) => !candidate.key || candidate.key.toUpperCase() === spaceKey.toUpperCase(),
  );
  if (!space?.id) {
    throw new Error(`Confluence space ${spaceKey} was not found on this site`);
  }
  return String(space.id);
}

async function createConfluencePage(
  artifact: SkillArtifact,
): Promise<{ id: string; url: string }> {
  const spaceKey = (process.env.SKILL_SPACE_KEY ?? "").trim();
  if (!spaceKey) {
    throw new Error(
      "SKILL_SPACE_KEY is not configured. Set it with `forge variables set SKILL_SPACE_KEY <space>`.",
    );
  }
  const parentId = (process.env.SKILL_LIBRARY_PAGE_ID ?? "").trim();
  const spaceId = await resolveSpaceId(spaceKey);

  // Confluence's v1 `/rest/api/content` create endpoint now returns 410 Gone
  // for apps; page creation uses the v2 API, which takes a numeric spaceId.
  const body: Record<string, unknown> = {
    spaceId,
    status: "current",
    title: `Skill — ${artifact.title}`.slice(0, 250),
    body: {
      // Template-shaped page: metadata, one copyable SKILL.md block, adoption
      // steps, then the readable body.
      representation: "storage",
      value: skillPageStorage(artifact),
    },
  };
  if (parentId) body.parentId = parentId;

  const response = await API.asApp().requestConfluence(route`/wiki/api/v2/pages`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Skill page could not be created in ${spaceKey} (HTTP ${response.status})${detail ? `: ${detail.slice(0, 300)}` : ""}`,
    );
  }

  const page = (await response.json()) as ConfluencePage;
  const base = page._links?.base ?? "";
  const webui = page._links?.webui ?? "";
  const fallback = artifact.sourceUrl
    ? `${new URL(artifact.sourceUrl).origin}/wiki/pages/${page.id}`
    : `confluence://page/${page.id}`;

  return { id: page.id, url: base && webui ? `${base}${webui}` : fallback };
}

async function commentOnIssue(issueKey: string, adf: unknown): Promise<void> {
  const response = await API.asApp().requestJira(
    route`/rest/api/3/issue/${issueKey}/comment`,
    {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ body: adf }),
    },
  );

  if (!response.ok) {
    throw new Error(
      `The skill was saved, but the Jira comment failed (HTTP ${response.status}).`,
    );
  }
}

export function outcomeAdf(outcome: string, artifact: SkillArtifact): unknown {
  return {
    type: "doc",
    version: 1,
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Outcome recorded for ", marks: [{ type: "strong" }] },
          { type: "text", text: artifact.title },
        ],
      },
      { type: "paragraph", content: [{ type: "text", text: outcome.slice(0, 2000) }] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Skill " },
          { type: "text", text: artifact.skillHash.slice(0, 12), marks: [{ type: "code" }] },
          ...(artifact.publishedPageUrl
            ? [
                { type: "text", text: " · " },
                {
                  type: "text",
                  text: "skill page",
                  marks: [{ type: "link", attrs: { href: artifact.publishedPageUrl } }],
                },
              ]
            : []),
        ],
      },
    ],
  };
}

/** Read the page, forge the skill, persist it. Never publishes publicly. */
export async function forgeArtifact(input: {
  issueKey: string;
  pageId: string;
  sourceUrl?: string | undefined;
  repo?: string | undefined;
}): Promise<SkillArtifact> {
  const page = await readConfluencePage(input.pageId);
  const response = await callCompose({
    document: { title: page.title, text: page.text, sourceUrl: input.sourceUrl },
    repo: input.repo,
    issueKey: input.issueKey,
  });

  const artifact: SkillArtifact = {
    issueKey: input.issueKey,
    title: response.title,
    markdown: response.markdown,
    skillHash: response.skillHash,
    fittedTo: response.fittedTo,
    sourceUrl: response.sourceUrl ?? input.sourceUrl ?? null,
    sourceTitle: page.title,
    pageId: input.pageId,
    generatedAt: new Date().toISOString(),
  };

  await saveArtifact(artifact);
  return artifact;
}

/** Write the artifact into the Confluence skill library and link the issue. */
export async function publishArtifact(
  issueKey: string,
): Promise<{ artifact: SkillArtifact; alreadyPublished: boolean }> {
  const artifact = await loadArtifact(issueKey);
  if (!artifact) throw new Error("Forge a skill on this issue first");

  if (artifact.publishedPageUrl) {
    return { artifact, alreadyPublished: true };
  }

  const page = await createConfluencePage(artifact);
  const updated: SkillArtifact = {
    ...artifact,
    publishedPageId: page.id,
    publishedPageUrl: page.url,
  };

  await commentOnIssue(
    issueKey,
    skillCommentAdf({
      title: updated.title,
      pageUrl: page.url,
      skillHash: updated.skillHash,
      fittedTo: updated.fittedTo,
      sourceUrl: updated.sourceUrl,
    }),
  );

  await saveArtifact(updated);
  return { artifact: updated, alreadyPublished: false };
}

/** Record what applying the skill actually changed, on the issue itself. */
export async function recordArtifactOutcome(
  issueKey: string,
  outcome: string,
): Promise<SkillArtifact> {
  if (outcome.length < 3) throw new Error("Describe the outcome in a sentence first");

  const artifact = await loadArtifact(issueKey);
  if (!artifact) throw new Error("Forge a skill on this issue first");

  const updated: SkillArtifact = {
    ...artifact,
    outcome: outcome.slice(0, 2000),
    outcomeAt: new Date().toISOString(),
  };

  await commentOnIssue(issueKey, outcomeAdf(updated.outcome!, updated));
  await saveArtifact(updated);
  return updated;
}

export function spaceConfigured(): boolean {
  return Boolean((process.env.SKILL_SPACE_KEY ?? "").trim());
}
