import { isConfluencePageUrl, parseConfluencePageId } from "./confluence";
import type { SkillArtifact } from "./types";

export type PanelStepKey = "forge" | "publish" | "receipt";
export type PanelStepStatus = "complete" | "current" | "upcoming";

export interface PanelStep {
  key: PanelStepKey;
  label: string;
  status: PanelStepStatus;
}

export interface PanelNotice {
  kind: "error" | "info" | "success";
  title: string;
  text: string;
  /** State reflected by the card/section below, used to suppress duplicate banners. */
  reflects?: "forged" | "published" | "outcome";
}

const STEP_LABELS: Record<PanelStepKey, string> = {
  forge: "Forge",
  publish: "Review & publish",
  receipt: "Receipt",
};

/** The three-step panel state derived from the persisted artifact. */
export function panelSteps(artifact: SkillArtifact | null): PanelStep[] {
  const forged = Boolean(artifact);
  const published = Boolean(artifact?.publishedPageUrl);
  const recorded = Boolean(artifact?.outcomeAt);

  const statuses: Record<PanelStepKey, PanelStepStatus> = {
    forge: forged ? "complete" : "current",
    publish: !forged ? "upcoming" : published ? "complete" : "current",
    receipt: !forged || !published ? "upcoming" : recorded ? "complete" : "current",
  };

  return (Object.keys(STEP_LABELS) as PanelStepKey[]).map((key) => ({
    key,
    label: STEP_LABELS[key],
    status: statuses[key],
  }));
}

export function panelStatus(artifact: SkillArtifact | null): {
  label: string;
  complete: boolean;
  currentStep: PanelStepKey;
} {
  if (!artifact) {
    return { label: "Step 1 of 3 · Forge a skill", complete: false, currentStep: "forge" };
  }
  if (artifact.outcomeAt) {
    return { label: "Complete · 3 of 3", complete: true, currentStep: "receipt" };
  }
  if (artifact.publishedPageUrl) {
    return { label: "Step 3 of 3 · Record the outcome", complete: false, currentStep: "receipt" };
  }
  return { label: "Step 2 of 3 · Review & publish", complete: false, currentStep: "publish" };
}

/** Prefill the source editor so Re-forge starts from the current artifact. */
export function sourceEditValues(artifact: SkillArtifact | null): {
  pageUrl: string;
  repo: string;
} {
  return {
    pageUrl: artifact?.sourceUrl ?? "",
    repo: artifact?.fittedTo ?? "",
  };
}

/** Prefill the receipt editor so Update receipt edits rather than blanks it. */
export function outcomeEditValues(artifact: SkillArtifact | null): {
  outcome: string;
  evidenceUrl: string;
  proof: string;
} {
  return {
    outcome: artifact?.outcome ?? "",
    evidenceUrl: artifact?.outcomeEvidenceUrl ?? "",
    proof: artifact?.outcomeProof ?? "",
  };
}

/**
 * Do not show a success banner when the artifact card/section already makes
 * the same state obvious. Errors and non-duplicative info notices still show.
 */
export function visibleNotice(
  notice: PanelNotice | null,
  artifact: SkillArtifact | null,
): PanelNotice | null {
  if (!notice) return null;
  if (notice.reflects === "forged" && artifact) return null;
  if (notice.reflects === "published" && artifact?.publishedPageUrl) return null;
  if (notice.reflects === "outcome" && artifact?.outcomeAt) return null;
  return notice;
}

export interface SourceValidation {
  pageError: string | null;
  repoError: string | null;
  valid: boolean;
}

const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/** Validate Step 1 inputs before invoking the forge, mirroring the backend checks. */
export function validateSourceInput(pageUrl: string, repo: string): SourceValidation {
  const page = (pageUrl ?? "").trim();
  const target = (repo ?? "").trim();

  let pageError: string | null = null;
  if (!page) {
    pageError = "Paste a Confluence page URL first.";
  } else if (!parseConfluencePageId(page)) {
    pageError = "That link has no page id. Copy the full URL (…/pages/123456/Title).";
  } else if (!isConfluencePageUrl(page)) {
    pageError = "Use a full Confluence page URL (https://…/wiki/…).";
  }

  const repoError =
    target && !REPO_RE.test(target)
      ? "Use owner/name, for example acme/api, or leave blank."
      : null;

  return { pageError, repoError, valid: !pageError && !repoError };
}

/** Inline validation for the optional evidence link; null when omitted or valid. */
export function evidenceUrlError(value: string): string | null {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" && parsed.hostname) return null;
  } catch {
    // Not a URL; fall through to the message.
  }
  return "Evidence link must be a full https:// URL (PR, commit, or CI run).";
}

export interface EvidenceDescriptor {
  kind: "pr" | "commit" | "ci" | "link";
  host: string;
  label: string;
}

/** Turn an evidence URL into a human label instead of a bare "Open evidence". */
export function describeEvidenceUrl(value: string): EvidenceDescriptor | null {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;

  const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  const parts = parsed.pathname.split("/").filter(Boolean);

  if (host === "github.com" && parts.length >= 2) {
    const [owner, repo, kind, id, extra] = parts;
    if ((kind === "pull" || kind === "pulls") && id) {
      return { kind: "pr", host, label: `Pull request ${owner}/${repo}#${id}` };
    }
    if ((kind === "commit" || kind === "commits") && id) {
      return { kind: "commit", host, label: `Commit ${owner}/${repo}@${id.slice(0, 7)}` };
    }
    if (kind === "actions" && id === "runs" && extra) {
      return { kind: "ci", host, label: `CI run ${owner}/${repo} #${extra}` };
    }
    return { kind: "link", host, label: `GitHub ${owner}/${repo}` };
  }

  if (host === "gitlab.com" && parts.length >= 2) {
    const dash = parts.indexOf("-");
    if (dash >= 2) {
      const kind = parts[dash + 1];
      const id = parts[dash + 2];
      const project = parts.slice(0, dash).join("/");
      if (kind && id) {
        if (kind === "merge_requests") {
          return { kind: "pr", host, label: `Merge request ${project}!${id}` };
        }
        if (kind === "commit" || kind === "commits") {
          return { kind: "commit", host, label: `Commit ${project}@${id.slice(0, 7)}` };
        }
        if (kind === "pipelines") {
          return { kind: "ci", host, label: `Pipeline ${project} #${id}` };
        }
      }
    }
  }

  return { kind: "link", host: host || "external", label: `Evidence link · ${host || "external"}` };
}
