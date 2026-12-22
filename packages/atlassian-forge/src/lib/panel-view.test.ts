import { describe, expect, it } from "vitest";
import {
  outcomeEditValues,
  panelStatus,
  panelSteps,
  sourceEditValues,
  visibleNotice,
} from "./panel-view";
import type { SkillArtifact } from "./types";

function artifact(overrides: Partial<SkillArtifact> = {}): SkillArtifact {
  return {
    issueKey: "CLSD-9",
    title: "Clear Bug Reporting with fondof",
    markdown: "<!-- forged -->\n# Clear Bug Reporting with fondof\n\nReport bugs clearly.",
    skillHash: "c9133ff288cb0000000000000000000000000000000000000000000000000000",
    fittedTo: "udirobert/fondof",
    sourceUrl: "https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/2523148/Logistics+Bug+Reporting+Process",
    sourceTitle: "Logistics Bug Reporting Process",
    pageId: "2523148",
    generatedAt: "2026-12-21T22:00:00.000Z",
    ...overrides,
  };
}

describe("panelSteps and panelStatus", () => {
  it("starts on Forge with all later steps upcoming", () => {
    expect(panelSteps(null).map((step) => step.status)).toEqual([
      "current",
      "upcoming",
      "upcoming",
    ]);
    expect(panelStatus(null)).toEqual({
      label: "Step 1 of 3 · Forge a skill",
      complete: false,
      currentStep: "forge",
    });
  });

  it("moves to Review & publish after forging", () => {
    const forged = artifact();
    expect(panelSteps(forged).map((step) => step.status)).toEqual([
      "complete",
      "current",
      "upcoming",
    ]);
    expect(panelStatus(forged)).toEqual({
      label: "Step 2 of 3 · Review & publish",
      complete: false,
      currentStep: "publish",
    });
  });

  it("moves to Receipt after publishing", () => {
    const published = artifact({ publishedPageUrl: "https://example.atlassian.net/wiki/pages/1" });
    expect(panelSteps(published).map((step) => step.status)).toEqual([
      "complete",
      "complete",
      "current",
    ]);
    expect(panelStatus(published)).toEqual({
      label: "Step 3 of 3 · Record the outcome",
      complete: false,
      currentStep: "receipt",
    });
  });

  it("is complete once an outcome is recorded", () => {
    const done = artifact({
      publishedPageUrl: "https://example.atlassian.net/wiki/pages/1",
      outcome: "Added the regression test first and fixed the crash.",
      outcomeAt: "2026-12-21T23:00:00.000Z",
    });
    expect(panelSteps(done).map((step) => step.status)).toEqual([
      "complete",
      "complete",
      "complete",
    ]);
    expect(panelStatus(done)).toEqual({
      label: "Complete · 3 of 3",
      complete: true,
      currentStep: "receipt",
    });
  });
});

describe("editor prefill", () => {
  it("restores the current source and repo when re-forging", () => {
    expect(sourceEditValues(artifact())).toEqual({
      pageUrl:
        "https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/2523148/Logistics+Bug+Reporting+Process",
      repo: "udirobert/fondof",
    });
    expect(sourceEditValues(null)).toEqual({ pageUrl: "", repo: "" });
  });

  it("restores the existing receipt when updating it", () => {
    const done = artifact({
      outcome: "Added the failing test first.",
      outcomeEvidenceUrl: "https://github.com/udirobert/fondof/pull/1",
      outcomeProof: "vitest: failed before, passes after",
    });
    expect(outcomeEditValues(done)).toEqual({
      outcome: "Added the failing test first.",
      evidenceUrl: "https://github.com/udirobert/fondof/pull/1",
      proof: "vitest: failed before, passes after",
    });
    expect(outcomeEditValues(null)).toEqual({ outcome: "", evidenceUrl: "", proof: "" });
  });
});

describe("visibleNotice", () => {
  it("keeps errors and already-published info visible", () => {
    const error = { kind: "error" as const, title: "Error", text: "HTTP 500" };
    const info = { kind: "info" as const, title: "Already published", text: "Existing page" };
    expect(visibleNotice(error, artifact())).toEqual(error);
    expect(visibleNotice(info, artifact({ publishedPageUrl: "https://example.test/page" }))).toEqual(info);
  });

  it("suppresses success banners duplicated by the artifact state", () => {
    const forged = {
      kind: "success" as const,
      title: "Done",
      text: "Skill forged.",
      reflects: "forged" as const,
    };
    expect(visibleNotice(forged, artifact())).toBeNull();
    expect(visibleNotice(forged, null)).toEqual(forged);

    const published = {
      kind: "success" as const,
      title: "Done",
      text: "Published.",
      reflects: "published" as const,
    };
    expect(visibleNotice(published, artifact())).toEqual(published);
    expect(
      visibleNotice(published, artifact({ publishedPageUrl: "https://example.test/page" })),
    ).toBeNull();

    const outcome = {
      kind: "success" as const,
      title: "Done",
      text: "Receipt recorded.",
      reflects: "outcome" as const,
    };
    expect(visibleNotice(outcome, artifact())).toEqual(outcome);
    expect(
      visibleNotice(outcome, artifact({ outcomeAt: "2026-12-21T23:00:00.000Z" })),
    ).toBeNull();
  });
});
