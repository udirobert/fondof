import { describe, expect, it } from "vitest";
import {
  forgeSkillResult,
  publishSkillResult,
  recordOutcomeResult,
  toRecentConfluencePage,
} from "./action-results";
import type { SkillArtifact } from "./types";

function artifact(overrides: Partial<SkillArtifact> = {}): SkillArtifact {
  return {
    issueKey: "ABC-123",
    title: "Deploy safety & rollback",
    markdown: "# Deploy safety & rollback\n\nFlag first, then ramp.",
    skillHash: "abcdef0123456789",
    fittedTo: "acme/api",
    sourceUrl: "https://acme.atlassian.net/wiki/spaces/ENG/pages/2/Runbook",
    sourceTitle: "Deploy runbook",
    pageId: "2",
    generatedAt: "2026-12-14T10:00:00.000Z",
    ...overrides,
  };
}

const payload = {
  context: { jira: { url: "https://acme.atlassian.net/browse/ABC-123?focus=1" } },
};

describe("toRecentConfluencePage", () => {
  it("builds a picker entry from linked Confluence page data", () => {
    expect(
      toRecentConfluencePage({
        id: "42",
        title: "Runbook",
        _links: {
          base: "https://acme.atlassian.net/wiki",
          webui: "/spaces/ENG/pages/42/Runbook",
        },
      }),
    ).toEqual({
      id: "42",
      title: "Runbook",
      url: "https://acme.atlassian.net/wiki/spaces/ENG/pages/42/Runbook",
    });
  });

  it("uses the response-level base when items only carry webui", () => {
    expect(
      toRecentConfluencePage(
        {
          id: "42",
          title: "Runbook",
          _links: { webui: "/spaces/ENG/pages/42/Runbook" },
        },
        "https://acme.atlassian.net/wiki",
      ),
    ).toEqual({
      id: "42",
      title: "Runbook",
      url: "https://acme.atlassian.net/wiki/spaces/ENG/pages/42/Runbook",
    });
  });

  it("builds a canonical page URL for space-home results and fallback titles", () => {
    expect(
      toRecentConfluencePage(
        {
          id: 327860,
          title: "Software Development",
          _links: { webui: "/spaces/SD/overview" },
        },
        "https://acme.atlassian.net/wiki",
      ),
    ).toEqual({
      id: "327860",
      title: "Software Development",
      url: "https://acme.atlassian.net/wiki/pages/327860",
    });
    expect(
      toRecentConfluencePage({ id: 7, _links: { webui: "/pages/7" } }, "https://acme.atlassian.net/wiki"),
    ).toEqual({
      id: "7",
      title: "Page 7",
      url: "https://acme.atlassian.net/wiki/pages/7",
    });
  });

  it("skips pages without any base URL", () => {
    expect(toRecentConfluencePage({ id: "9", title: "No link" })).toBeNull();
  });
});

describe("forgeSkillResult", () => {
  it("returns the artifact-first summary, install path, and portable preview", () => {
    const result = forgeSkillResult(artifact(), payload);
    expect(result).toMatchObject({
      ok: true,
      issueKey: "ABC-123",
      issueUrl: "https://acme.atlassian.net/browse/ABC-123",
      title: "Deploy safety & rollback",
      skillName: "deploy-safety-rollback",
      fittedTo: "acme/api",
      installPath: "deploy-safety-rollback/SKILL.md",
      truncated: false,
    });
    expect(result.preview.startsWith("---\nname: \"deploy-safety-rollback\"")).toBe(true);
    expect(result.preview).not.toContain("<!-- Forged with fondof");
    expect(result.next).toMatch(/Summarize title, fitted repo, path, and hash first/);
  });

  it("bounds a very long preview and flags truncation", () => {
    const result = forgeSkillResult(artifact({ markdown: "x".repeat(25_000) }), payload);
    expect(result.truncated).toBe(true);
    expect(result.preview.length).toBeLessThan(25_000);
    expect(result.preview).toContain("more characters are on the skill page");
  });
});

describe("publishSkillResult", () => {
  const published = artifact({
    publishedPageUrl: "https://acme.atlassian.net/wiki/spaces/SKILL/pages/9/Skill",
  });

  it("confirms the target and includes the post-publish handoff", () => {
    const result = publishSkillResult(published, false, payload);
    expect(result).toMatchObject({
      ok: true,
      issueKey: "ABC-123",
      issueUrl: "https://acme.atlassian.net/browse/ABC-123",
      alreadyPublished: false,
      pageUrl: "https://acme.atlassian.net/wiki/spaces/SKILL/pages/9/Skill",
      publishTarget: "Confluence skill library page, linked in a comment on the issue",
      handoff: {
        skillName: "deploy-safety-rollback",
        installPath: "deploy-safety-rollback/SKILL.md",
      },
    });
    expect(result.handoff.prompt).toContain("Published copy:");
    expect(result.note).toMatch(/Created the skill page/);
  });

  it("describes an already-published skill as a no-op", () => {
    const result = publishSkillResult(published, true, payload);
    expect(result.alreadyPublished).toBe(true);
    expect(result.note).toMatch(/already published; the existing page is unchanged/);
  });
});

describe("recordOutcomeResult", () => {
  it("labels the receipt as operator-recorded with evidence and proof", () => {
    const result = recordOutcomeResult(
      artifact({
        outcome: "Flagged the migration and added a regression test.",
        outcomeAt: "2026-12-21T23:00:00.000Z",
        outcomeEvidenceUrl: "https://github.com/acme/api/pull/1",
        outcomeProof: "vitest: failed before, passes after",
        publishedPageUrl: "https://acme.atlassian.net/wiki/spaces/SKILL/pages/9/Skill",
      }),
      payload,
    );
    expect(result).toMatchObject({
      ok: true,
      issueKey: "ABC-123",
      issueUrl: "https://acme.atlassian.net/browse/ABC-123",
      outcomeRecordedAt: "2026-12-21T23:00:00.000Z",
      evidenceUrl: "https://github.com/acme/api/pull/1",
      proof: "vitest: failed before, passes after",
      skillPage: "https://acme.atlassian.net/wiki/spaces/SKILL/pages/9/Skill",
      receiptType: "operator-recorded",
    });
    expect(result.note).toMatch(/not automatically verified impact/);
  });

  it("returns nulls for omitted evidence and missing issue URL context", () => {
    const result = recordOutcomeResult(artifact({ outcomeAt: "2026-12-21T23:00:00.000Z" }), {});
    expect(result.evidenceUrl).toBeNull();
    expect(result.proof).toBeNull();
    expect(result.skillPage).toBeNull();
    expect(result.issueUrl).toBeNull();
  });
});
