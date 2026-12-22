/**
 * Pure response shapes for Rovo actions and the Step 1 recent-page picker.
 *
 * Kept free of @forge imports so the agent-facing contract is pinned by unit
 * tests instead of only exercised live.
 */

import { actionIssueUrl, boundMarkdown, type ActionPayload } from "./actions-args";
import { agentHandoff, skillMarkdown, skillName } from "./skill-page";
import type { SkillArtifact } from "./types";

export interface ConfluencePageLinkLike {
  id: string | number;
  title?: string;
  _links?: { base?: string; webui?: string };
}

export interface RecentConfluencePage {
  id: string;
  title: string;
  url: string;
}

/**
 * Map a Confluence v2 page into the picker shape; null when not linkable.
 *
 * The list API puts `base` on the response root (not on each item) and only
 * `webui` on each page. Space-home results use a `/spaces/KEY/overview`
 * webui that carries no page id, so those fall back to `/wiki/pages/<id>`,
 * which our URL parser and Confluence both accept.
 */
export function toRecentConfluencePage(
  page: ConfluencePageLinkLike,
  responseBase = "",
): RecentConfluencePage | null {
  const base = page._links?.base || responseBase;
  if (!base) return null;
  const webui = page._links?.webui ?? "";
  const url = /\/pages\/\d+/.test(webui) ? `${base}${webui}` : `${base}/pages/${page.id}`;
  return {
    id: String(page.id),
    title: page.title || `Page ${page.id}`,
    url,
  };
}

export interface ForgeSkillResult {
  ok: true;
  issueKey: string;
  issueUrl: string | null;
  title: string;
  skillName: string;
  skillHash: string;
  fittedTo: string | null;
  sourcePage: string | null;
  installPath: string;
  preview: string;
  truncated: boolean;
  next: string;
}

/** Artifact-first summary plus a bounded portable SKILL.md preview. */
export function forgeSkillResult(
  artifact: SkillArtifact,
  payload: ActionPayload,
): ForgeSkillResult {
  const handoff = agentHandoff(artifact);
  const preview = boundMarkdown(skillMarkdown(artifact));

  return {
    ok: true,
    issueKey: artifact.issueKey,
    issueUrl: actionIssueUrl(payload),
    title: artifact.title,
    skillName: handoff.skillName,
    skillHash: artifact.skillHash,
    fittedTo: artifact.fittedTo,
    sourcePage: artifact.sourceUrl,
    installPath: handoff.installPath,
    preview: preview.markdown,
    truncated: preview.truncated,
    next: "Summarize title, fitted repo, path, and hash first. Show the SKILL.md preview or a short excerpt only if the user wants it, and get agreement before calling publish-skill. Call record-outcome once the skill has been applied and checked.",
  };
}

export interface PublishSkillResult {
  ok: true;
  issueKey: string;
  issueUrl: string | null;
  alreadyPublished: boolean;
  title: string;
  skillName: string;
  skillHash: string;
  pageUrl: string | null;
  publishTarget: string;
  handoff: ReturnType<typeof agentHandoff>;
  note: string;
  next: string;
}

export function publishSkillResult(
  artifact: SkillArtifact,
  alreadyPublished: boolean,
  payload: ActionPayload,
): PublishSkillResult {
  return {
    ok: true,
    issueKey: artifact.issueKey,
    issueUrl: actionIssueUrl(payload),
    alreadyPublished,
    title: artifact.title,
    skillName: skillName(artifact.title),
    skillHash: artifact.skillHash,
    pageUrl: artifact.publishedPageUrl ?? null,
    publishTarget: "Confluence skill library page, linked in a comment on the issue",
    handoff: agentHandoff(artifact),
    note: alreadyPublished
      ? "This issue's skill was already published; the existing page is unchanged."
      : "Created the skill page and linked it in a comment on the issue.",
    next: "Confirm the issue key and the skill page URL, then share the install path and starter prompt when the user is ready to apply it.",
  };
}

export interface RecordOutcomeResult {
  ok: true;
  issueKey: string;
  issueUrl: string | null;
  title: string;
  skillName: string;
  skillHash: string;
  outcomeRecordedAt: string | undefined;
  evidenceUrl: string | null;
  proof: string | null;
  skillPage: string | null;
  receiptType: "operator-recorded";
  note: string;
}

export function recordOutcomeResult(
  artifact: SkillArtifact,
  payload: ActionPayload,
): RecordOutcomeResult {
  return {
    ok: true,
    issueKey: artifact.issueKey,
    issueUrl: actionIssueUrl(payload),
    title: artifact.title,
    skillName: skillName(artifact.title),
    skillHash: artifact.skillHash,
    outcomeRecordedAt: artifact.outcomeAt,
    evidenceUrl: artifact.outcomeEvidenceUrl ?? null,
    proof: artifact.outcomeProof ?? null,
    skillPage: artifact.publishedPageUrl ?? null,
    receiptType: "operator-recorded",
    note: "Recorded as a Jira comment. This is an operator-recorded receipt, not automatically verified impact.",
  };
}
