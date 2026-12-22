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
import { cleanEvidenceUrl, cleanProof, outcomeAdf } from "./outcome";
import { skillPageStorage } from "./skill-page";
import type { RemoteComposeResponse, SkillArtifact } from "./types";

export { outcomeAdf };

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
  spaceId?: string | number;
  body?: { storage?: { value?: string } };
  _links?: { base?: string; webui?: string };
}

export interface RecentConfluencePage {
  id: string;
  title: string;
  url: string;
}

/**
 * Recently modified Confluence pages for the Step 1 picker. Best-effort: a
 * failed lookup must never block forging a skill, so it returns an empty list.
 */
export async function recentConfluencePages(limit = 5): Promise<RecentConfluencePage[]> {
  try {
    const response = await API.asApp().requestConfluence(
      route`/wiki/api/v2/pages?limit=${limit}&sort=-modified-date&status=current`,
    );
    if (!response.ok) return [];
    const data = (await response.json()) as { results?: ConfluencePage[] };
    return (data.results ?? [])
      .map((page) => {
        const base = page._links?.base ?? "";
        const webui = page._links?.webui ?? "";
        return {
          id: String(page.id),
          title: page.title || `Page ${page.id}`,
          url: base && webui ? `${base}${webui}` : "",
        };
      })
      .filter((page) => Boolean(page.url))
      .slice(0, limit);
  } catch {
    return [];
  }
}

interface ConfluenceSpace {
  id?: string | number;
  key?: string;
  type?: string;
  name?: string;
}

export interface PublishSpaceCandidate {
  id: string;
  key?: string;
  type?: string;
}

function toSpaceCandidate(space: ConfluenceSpace): PublishSpaceCandidate | null {
  if (space.id === undefined || space.id === null) return null;
  return {
    id: String(space.id),
    ...(space.key ? { key: space.key } : {}),
    ...(space.type ? { type: space.type } : {}),
  };
}

/**
 * Choose where a published skill page lands. An existing configured space wins;
 * otherwise publish beside the source page, or into the first global space on a
 * fresh site (with personal spaces only as a last resort).
 */
export function selectPublishSpace(input: {
  configured?: PublishSpaceCandidate | null;
  sourceSpaceId?: string | null;
  available: PublishSpaceCandidate[];
}): PublishSpaceCandidate | null {
  if (input.configured?.id) return input.configured;
  const spaces = input.available.filter((space) => Boolean(space.id));
  if (input.sourceSpaceId) {
    const sourceId = String(input.sourceSpaceId);
    return spaces.find((space) => space.id === sourceId) ?? { id: sourceId };
  }
  return (
    spaces.find(
      (space) => space.type !== "personal" && !(space.key ?? "").startsWith("~"),
    ) ??
    spaces[0] ??
    null
  );
}

export function shouldRetryCreateWithoutParent(status: number, parentId: string): boolean {
  return Boolean(parentId.trim()) && (status === 400 || status === 404);
}

export async function readConfluencePage(
  pageId: string,
): Promise<{ title: string; text: string; spaceId?: string }> {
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

  return {
    title: page.title || `Page ${pageId}`,
    text,
    ...(page.spaceId !== undefined && page.spaceId !== null
      ? { spaceId: String(page.spaceId) }
      : {}),
  };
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

async function findSpaceByKey(spaceKey: string): Promise<PublishSpaceCandidate | null> {
  const response = await API.asApp().requestConfluence(
    route`/wiki/api/v2/spaces?keys=${encodeURIComponent(spaceKey)}`,
  );
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Confluence space ${spaceKey} could not be resolved (HTTP ${response.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`,
    );
  }
  const spaces = (await response.json()) as { results?: ConfluenceSpace[] };
  const space = spaces.results?.find(
    (candidate) => !candidate.key || candidate.key.toUpperCase() === spaceKey.toUpperCase(),
  );
  return space ? toSpaceCandidate(space) : null;
}

async function listSpaces(): Promise<PublishSpaceCandidate[]> {
  const response = await API.asApp().requestConfluence(
    route`/wiki/api/v2/spaces?limit=250&status=current`,
  );
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Confluence spaces could not be listed (HTTP ${response.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`,
    );
  }
  const data = (await response.json()) as { results?: ConfluenceSpace[] };
  return (data.results ?? [])
    .map(toSpaceCandidate)
    .filter((space): space is PublishSpaceCandidate => Boolean(space));
}

async function sourceSpaceIdFor(artifact: SkillArtifact): Promise<string | null> {
  if (artifact.sourceSpaceId) return artifact.sourceSpaceId;
  if (!artifact.pageId) return null;
  const response = await API.asApp().requestConfluence(
    route`/wiki/api/v2/pages/${artifact.pageId}`,
  );
  if (!response.ok) return null;
  const page = (await response.json()) as ConfluencePage;
  return page.spaceId !== undefined && page.spaceId !== null ? String(page.spaceId) : null;
}

async function resolvePublishSpace(
  artifact: SkillArtifact,
): Promise<{ spaceId: string; spaceKey: string }> {
  const configuredKey = (process.env.SKILL_SPACE_KEY ?? "").trim();
  const configured = configuredKey ? await findSpaceByKey(configuredKey) : null;
  if (configured) {
    return { spaceId: configured.id, spaceKey: configured.key ?? configuredKey };
  }

  // A clean site will not have the demo space, so publish beside the source
  // page when possible. If the source page is gone, fall back to the first
  // global space on the site (personal spaces only if nothing else exists).
  const sourceSpaceId = await sourceSpaceIdFor(artifact);
  if (sourceSpaceId) {
    const selected = selectPublishSpace({ sourceSpaceId, available: [] });
    if (selected) {
      return { spaceId: selected.id, spaceKey: selected.key ?? "the source page's space" };
    }
  }
  const available = await listSpaces();
  const selected = selectPublishSpace({ sourceSpaceId: null, available });
  if (!selected) {
    throw new Error(
      "No Confluence space is available for the skill library. Create a space or set SKILL_SPACE_KEY to an existing space.",
    );
  }
  return { spaceId: selected.id, spaceKey: selected.key ?? selected.id };
}

async function createConfluencePage(
  artifact: SkillArtifact,
): Promise<{ id: string; url: string }> {
  const { spaceId, spaceKey } = await resolvePublishSpace(artifact);
  const parentId = (process.env.SKILL_LIBRARY_PAGE_ID ?? "").trim();
  const title = `Skill — ${artifact.title}`.slice(0, 250);
  const storage = skillPageStorage(artifact);

  // Confluence's v1 `/rest/api/content` create endpoint now returns 410 Gone
  // for apps; page creation uses the v2 API, which takes a numeric spaceId.
  const postPage = (effectiveParentId?: string) => {
    const body: Record<string, unknown> = {
      spaceId,
      status: "current",
      title,
      body: {
        // Template-shaped page: metadata, one copyable SKILL.md block, adoption
        // steps, then the readable body.
        representation: "storage",
        value: storage,
      },
    };
    if (effectiveParentId) body.parentId = effectiveParentId;
    return API.asApp().requestConfluence(route`/wiki/api/v2/pages`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    });
  };

  let response = await postPage(parentId || undefined);
  // SKILL_LIBRARY_PAGE_ID belongs to the demo site; on a fresh install that
  // parent does not exist (or lives in another space). Retry at the space root
  // rather than leaving a forged skill permanently unpublishable.
  if (!response.ok && shouldRetryCreateWithoutParent(response.status, parentId)) {
    response = await postPage();
  }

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
    ...(page.spaceId ? { sourceSpaceId: page.spaceId } : {}),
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
  evidence?: { evidenceUrl?: unknown; proof?: unknown },
): Promise<SkillArtifact> {
  const summary = outcome.trim();
  if (summary.length < 3) throw new Error("Describe the outcome in a sentence first");

  const artifact = await loadArtifact(issueKey);
  if (!artifact) throw new Error("Forge a skill on this issue first");

  const evidenceUrl = cleanEvidenceUrl(evidence?.evidenceUrl);
  const proof = cleanProof(evidence?.proof);

  const updated: SkillArtifact = {
    ...artifact,
    outcome: summary.slice(0, 2000),
    outcomeAt: new Date().toISOString(),
  };
  if (evidenceUrl) updated.outcomeEvidenceUrl = evidenceUrl;
  else delete updated.outcomeEvidenceUrl;
  if (proof) updated.outcomeProof = proof;
  else delete updated.outcomeProof;

  await commentOnIssue(issueKey, outcomeAdf(updated.outcome!, updated));
  await saveArtifact(updated);
  return updated;
}
