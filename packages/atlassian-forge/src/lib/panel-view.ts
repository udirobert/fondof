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
