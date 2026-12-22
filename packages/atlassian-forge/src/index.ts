/**
 * fondof Forge entry points.
 *
 * Three surfaces share one implementation in ./lib/flow:
 *  - the Jira issue panel (`resolver` module → index.handler)
 *  - Rovo actions and MCP tools (`action` + `rovo:mcp` → the named exports at
 *    the bottom of this file)
 *  - the bundled `rovo:skill` in skills/fondof-confluence-skill, which tells a
 *    `rovo:agent` when to call those actions
 *
 * What this app does NOT claim: artifacts forged at runtime do not become
 * bundled `rovo:skill` modules. They are tenant-specific Confluence pages that
 * can be copied into any agent. The bundled skill is static app code.
 */

import Resolver from "@forge/resolver";
import {
  ISSUE_KEY_RE,
  actionIssueKey,
  actionIssueUrl,
  actionPageSource,
  boundMarkdown,
  type ActionPayload,
} from "./lib/actions-args";
import {
  forgeArtifact,
  loadArtifact,
  parsePageInput,
  publishArtifact,
  recentConfluencePages,
  recordArtifactOutcome,
} from "./lib/flow";
import { agentHandoff, panelPayload, skillMarkdown, skillName } from "./lib/skill-page";

function requireIssueKey(payload: { issueKey?: unknown }): string {
  const issueKey = typeof payload.issueKey === "string" ? payload.issueKey.trim() : "";
  if (!ISSUE_KEY_RE.test(issueKey)) {
    throw new Error("Missing or invalid Jira issue key");
  }
  return issueKey;
}

const resolver = new Resolver();

/** Restore the artifact for this issue when the panel opens. */
resolver.define("load", async (req) => {
  const issueKey = requireIssueKey(req.payload as { issueKey?: unknown });
  const artifact = await loadArtifact(issueKey);
  return panelPayload(artifact);
});

/** Recent pages for the Step 1 picker. Never blocks the panel if unavailable. */
resolver.define("recentPages", async () => {
  return { pages: await recentConfluencePages() };
});

/** Read the page, forge the skill, persist it. No public publish. */
resolver.define("generate", async (req) => {
  const payload = req.payload as {
    issueKey?: unknown;
    pageUrl?: unknown;
    repo?: unknown;
  };
  const issueKey = requireIssueKey(payload);
  const pageInput = typeof payload.pageUrl === "string" ? payload.pageUrl.trim() : "";

  if (!pageInput) throw new Error("Paste a Confluence page URL first");

  const { pageId, sourceUrl } = parsePageInput(pageInput);
  const repo = typeof payload.repo === "string" ? payload.repo.trim() : "";
  const artifact = await forgeArtifact({
    issueKey,
    pageId,
    sourceUrl,
    repo: repo || undefined,
  });

  return panelPayload(artifact);
});

/** Write the artifact into the Confluence skill library and link the issue. */
resolver.define("publish", async (req) => {
  const issueKey = requireIssueKey(req.payload as { issueKey?: unknown });
  const result = await publishArtifact(issueKey);
  return { ...result, ...panelPayload(result.artifact) };
});

/** Record what applying the skill actually changed, on the issue itself. */
resolver.define("recordOutcome", async (req) => {
  const payload = req.payload as {
    issueKey?: unknown;
    outcome?: unknown;
    evidenceUrl?: unknown;
    proof?: unknown;
  };
  const issueKey = requireIssueKey(payload);
  const outcome = typeof payload.outcome === "string" ? payload.outcome.trim() : "";
  const artifact = await recordArtifactOutcome(issueKey, outcome, {
    evidenceUrl: payload.evidenceUrl,
    proof: payload.proof,
  });
  return panelPayload(artifact);
});

export const handler = resolver.getDefinitions();

// ---------------------------------------------------------------------------
// Rovo actions (exposed as MCP tools through the rovo:mcp module).
//
// Signatures follow the Rovo action contract: (payload, context). The payload
// carries the declared inputs plus a `context` object; both are passed through
// to the helpers so an action invoked from an issue or a page needs no ids.
// Return values go back to the agent, so they are summary JSON, not full state.
// ---------------------------------------------------------------------------

/** `forge-skill` — read a Confluence page and forge a skill fitted to the repo. */
export async function forgeSkill(payload: ActionPayload): Promise<unknown> {
  const issueKey = actionIssueKey(payload);
  const { pageUrl, contentId } = actionPageSource(payload);

  const page = pageUrl
    ? parsePageInput(pageUrl)
    : contentId
      ? { pageId: contentId, sourceUrl: undefined }
      : null;

  if (!page) {
    throw new Error(
      "Name a Confluence page (full URL) or run this action while viewing the page you want to use.",
    );
  }

  const repo = typeof payload.repo === "string" ? payload.repo.trim() : "";
  const artifact = await forgeArtifact({
    issueKey,
    pageId: page.pageId,
    sourceUrl: page.sourceUrl,
    repo: repo || undefined,
  });
  const handoff = agentHandoff(artifact);
  // Preview the exact portable SKILL.md (frontmatter + body) the panel shows,
  // bounded so an agent does not dump a huge block into chat by default.
  const preview = boundMarkdown(skillMarkdown(artifact));

  return {
    ok: true,
    issueKey,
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

/** `publish-skill` — write the forged skill into the skill library. */
export async function publishSkill(payload: ActionPayload): Promise<unknown> {
  const issueKey = actionIssueKey(payload);
  const { artifact, alreadyPublished } = await publishArtifact(issueKey);

  return {
    ok: true,
    issueKey,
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

/** `record-outcome` — note what applying the skill actually changed. */
export async function recordOutcome(payload: ActionPayload): Promise<unknown> {
  const issueKey = actionIssueKey(payload);
  const outcome = typeof payload.outcome === "string" ? payload.outcome.trim() : "";
  const artifact = await recordArtifactOutcome(issueKey, outcome, {
    evidenceUrl: payload.evidenceUrl,
    proof: payload.proof,
  });

  return {
    ok: true,
    issueKey,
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
