import { describe, expect, it } from "vitest";
import { cleanEvidenceUrl, cleanProof, outcomeAdf } from "./outcome";
import type { SkillArtifact } from "./types";

const artifact: SkillArtifact = {
  issueKey: "ABC-123",
  title: "Failing regression test first",
  markdown: "# Failing regression test first",
  skillHash: "abcdef0123456789",
  fittedTo: "acme/api",
  sourceUrl: "https://acme.atlassian.net/wiki/spaces/ENG/pages/2/Testing",
  sourceTitle: "Testing standard",
  pageId: "2",
  generatedAt: "2026-12-21T10:00:00.000Z",
  publishedPageId: "99",
  publishedPageUrl: "https://acme.atlassian.net/wiki/spaces/ENG/pages/99/Skill",
  outcome: "Fixed invalid entity decoding.",
  outcomeAt: "2026-12-21T11:00:00.000Z",
};

describe("cleanEvidenceUrl", () => {
  it("accepts a full https evidence URL and trims whitespace", () => {
    expect(cleanEvidenceUrl("  https://github.com/acme/api/pull/1  ")).toBe(
      "https://github.com/acme/api/pull/1",
    );
  });

  it("returns null when the optional field is empty", () => {
    expect(cleanEvidenceUrl("")).toBeNull();
    expect(cleanEvidenceUrl("   ")).toBeNull();
    expect(cleanEvidenceUrl(undefined)).toBeNull();
  });

  it("rejects non-https and malformed links", () => {
    expect(() => cleanEvidenceUrl("http://github.com/acme/api/pull/1")).toThrow(
      /full https:\/\/ URL/,
    );
    expect(() => cleanEvidenceUrl("javascript:alert(1)")).toThrow(/full https:\/\/ URL/);
    expect(() => cleanEvidenceUrl("/pull/1")).toThrow(/full https:\/\/ URL/);
    expect(() => cleanEvidenceUrl("not a url")).toThrow(/full https:\/\/ URL/);
  });
});

describe("cleanProof", () => {
  it("trims and bounds the proof line", () => {
    expect(cleanProof("  pnpm test — 290 passed  ")).toBe("pnpm test — 290 passed");
    expect(cleanProof("x".repeat(600))?.length).toBe(500);
    expect(cleanProof("   ")).toBeNull();
  });
});

describe("outcomeAdf", () => {
  it("includes the summary, evidence link, proof, and honest receipt label", () => {
    const adf = outcomeAdf("Fixed invalid entity decoding.", {
      ...artifact,
      outcomeEvidenceUrl: "https://github.com/acme/api/pull/1",
      outcomeProof: "pnpm test — failed before, passes after",
    });
    const json = JSON.stringify(adf);

    expect(adf.type).toBe("doc");
    expect(adf.version).toBe(1);
    expect(json).toContain("Fixed invalid entity decoding.");
    expect(json).toContain("https://github.com/acme/api/pull/1");
    expect(json).toContain("pnpm test — failed before, passes after");
    expect(json).toContain("Operator-recorded receipt with linked evidence");
    expect(json).toContain("not automatically verified impact");
    expect(json).toContain("https://acme.atlassian.net/wiki/spaces/ENG/pages/99/Skill");
  });

  it("stays valid for legacy outcome-only receipts", () => {
    const json = JSON.stringify(outcomeAdf("Changed the rollout checklist.", artifact));
    expect(json).toContain("Changed the rollout checklist.");
    expect(json).not.toContain("Evidence:");
    expect(json).not.toContain("Proof:");
    expect(json).toContain("Operator-recorded receipt; not automatically verified impact.");
  });
});
