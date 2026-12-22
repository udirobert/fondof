import { describe, expect, it } from "vitest";
import {
  agentHandoff,
  panelPayload,
  skillBody,
  skillDescription,
  skillMarkdown,
  skillName,
  skillPageStorage,
} from "./skill-page";
import type { SkillArtifact } from "./types";

const artifact: SkillArtifact = {
  issueKey: "ABC-123",
  title: "Deploy safety & rollback",
  markdown: [
    "<!-- Forged with fondof | Fitted for: acme/api | Sources:",
    "  - https://acme.atlassian.net/wiki/spaces/ENG/pages/2/Runbook",
    "-->",
    "",
    "# Deploy safety & rollback",
    "",
    "## Context",
    "Ramp behind a flag.",
    "",
    "## Guidance",
    "- Flag first",
    "- Then ramp",
    "",
    "---",
    "*Forged with [fondof](https://fondof.netlify.app) · Fitted for acme/api*",
  ].join("\n"),
  skillHash: "abcdef0123456789",
  fittedTo: "acme/api",
  sourceUrl: "https://acme.atlassian.net/wiki/spaces/ENG/pages/2/Runbook",
  sourceTitle: "Deploy runbook",
  pageId: "2",
  generatedAt: "2026-12-14T10:00:00.000Z",
};

describe("skillName", () => {
  it("produces a valid skill directory name", () => {
    expect(skillName("Deploy safety & rollback")).toBe("deploy-safety-rollback");
  });

  it("trims hyphens, collapses punctuation, and stays within 55 characters", () => {
    expect(skillName("  --Rollback: the *last* line of defence--  ")).toBe(
      "rollback-the-last-line-of-defence",
    );
    const long = skillName("x".repeat(120));
    expect(long.length).toBeLessThanOrEqual(55);
    expect(long.startsWith("-")).toBe(false);
    expect(long.endsWith("-")).toBe(false);
  });

  it("falls back instead of emitting an empty or non-Latin name", () => {
    expect(skillName("배포 안전")).toBe("fondof-skill");
    expect(skillName("!!!")).toBe("fondof-skill");
    expect(skillName("")).toBe("fondof-skill");
  });
});

describe("skillDescription", () => {
  it("names the source and repo and is long enough to be discoverable", () => {
    const description = skillDescription(artifact);
    expect(description).toContain("Deploy runbook");
    expect(description).toContain("acme/api");
    expect(description.length).toBeGreaterThanOrEqual(50);
    expect(description.length).toBeLessThanOrEqual(1024);
    expect(description).not.toContain("\n");
  });

  it("degrades honestly without a repo", () => {
    const description = skillDescription({ ...artifact, fittedTo: null });
    expect(description).toContain("general engineering work");
  });
});

describe("skillMarkdown", () => {
  it("composes deterministic frontmatter around the body", () => {
    const md = skillMarkdown(artifact);

    expect(md.startsWith("---\n")).toBe(true);
    expect(md).toContain('name: "deploy-safety-rollback"');
    expect(md).toContain('fitted_to: "acme/api"');
    expect(md).toContain('issue_key: "ABC-123"');
    expect(md).toContain('skill_hash: "abcdef0123456789"');
    expect(md).toMatch(/^---\n[\s\S]*\n---\n\n# Deploy safety/);
  });

  it("drops the generator's HTML-comment preamble from the adopted body", () => {
    const md = skillMarkdown(artifact);
    expect(md).not.toContain("<!-- Forged with fondof");
    expect(skillBody(artifact).startsWith("# Deploy safety")).toBe(true);
  });

  it("never emits two frontmatter blocks if the artifact already has one", () => {
    const md = skillMarkdown({
      ...artifact,
      markdown: `---\nname: "old"\ndescription: "stale"\n---\n\n# Real body`,
    });
    // Exactly one frontmatter block opens the file; the body's own `---`
    // horizontal rule must not be mistaken for a second one.
    expect(md.match(/^---\n/g)?.length).toBe(1);
    expect(md).not.toContain('name: "old"');
    expect(md).not.toContain('description: "stale"');
    expect(md).toContain("# Real body");
  });

  it("escapes quotes and collapses whitespace in YAML values", () => {
    const md = skillMarkdown({
      ...artifact,
      title: 'He said "ship it"',
      fittedTo: null,
    });
    expect(md).toContain('name: "he-said-ship-it"');
    expect(md).toContain('fitted_to: "general"');
    expect(md).not.toContain('He said "ship it": reusable');
  });
});

describe("agentHandoff", () => {
  it("names the install path and ties the starter prompt to the issue", () => {
    const handoff = agentHandoff(artifact);
    expect(handoff.skillName).toBe("deploy-safety-rollback");
    expect(handoff.installPath).toBe("deploy-safety-rollback/SKILL.md");
    expect(handoff.prompt).toContain('"deploy-safety-rollback" skill');
    expect(handoff.prompt).toContain("ABC-123");
    expect(handoff.prompt).toContain("in acme/api");
    expect(handoff.prompt).not.toContain("Published copy:");
  });

  it("includes the published page URL once published", () => {
    const published = {
      ...artifact,
      publishedPageUrl: "https://acme.atlassian.net/wiki/spaces/SKILL/pages/9/Skill",
    };
    const handoff = agentHandoff(published);
    expect(handoff.prompt).toContain(
      "Published copy: https://acme.atlassian.net/wiki/spaces/SKILL/pages/9/Skill.",
    );
    expect(handoff.prompt).not.toMatch(/\s{2,}/);
  });

  it("omits repository context when the skill is unfitted", () => {
    const handoff = agentHandoff({ ...artifact, fittedTo: null });
    expect(handoff.prompt).toContain("for ABC-123.");
    expect(handoff.prompt).not.toContain(" in ");
  });
});

describe("panelPayload", () => {
  it("returns the canonical portable SKILL.md for the panel preview and copy action", () => {
    const payload = panelPayload(artifact);
    expect(payload.artifact).toBe(artifact);
    expect(payload.portableMarkdown).toBe(skillMarkdown(artifact));
    expect(payload.portableMarkdown).toContain('name: "deploy-safety-rollback"');
    expect(payload.handoff).toEqual(agentHandoff(artifact));
  });

  it("returns nulls when no artifact exists yet", () => {
    expect(panelPayload(null)).toEqual({
      artifact: null,
      portableMarkdown: null,
      handoff: null,
    });
  });
});

describe("skillPageStorage", () => {
  it("wraps the whole skill in one copyable code macro", () => {
    const storage = skillPageStorage(artifact);
    expect(storage).toContain('ac:name="code"');
    expect(storage).toContain('ac:name="title">SKILL.md</ac:parameter>');
    expect(storage).toContain("deploy-safety-rollback/SKILL.md");
    expect(storage).toContain('name: "deploy-safety-rollback"');
    expect(storage).toContain("## Guidance");
  });

  it("keeps CDATA valid when the skill text contains a terminator", () => {
    const storage = skillPageStorage({
      ...artifact,
      markdown: "# CDATA\n\nUse ]]> to close a section.",
    });
    expect(storage).toContain("]]]]><![CDATA[>");
    // The raw terminator must never appear unsplit inside the block.
    expect(storage).not.toContain("Use ]]> to close");
  });

  it("renders the body for reading and escapes unsafe links", () => {
    const storage = skillPageStorage(artifact);
    expect(storage).toContain("<h1>Deploy safety &amp; rollback</h1>");
    expect(storage).toContain("<li>Flag first</li>");
    expect(storage).toContain("<h2>How to adopt this skill</h2>");
  });

  it("escapes model output and refuses javascript: links", () => {
    const storage = skillPageStorage({
      ...artifact,
      markdown: "Run <script>alert(1)</script> then see [docs](javascript:alert(1)).",
    });
    // The verbatim skill text may contain markup, but only inside the code
    // macro's CDATA, where Confluence renders it as text. The surrounding page
    // markup must be clean.
    const withoutSkillBlock = storage.replace(
      /<ac:plain-text-body>[\s\S]*?<\/ac:plain-text-body>/,
      "",
    );
    expect(withoutSkillBlock).not.toContain("<script>");
    expect(withoutSkillBlock).not.toContain("javascript:");
    expect(storage).toContain("&lt;script&gt;");
    expect(storage).toContain("<![CDATA[---\nname:");
  });

  it("links the source page and shows the repository it was fitted to", () => {
    const storage = skillPageStorage(artifact);
    expect(storage).toContain(
      '<a href="https://acme.atlassian.net/wiki/spaces/ENG/pages/2/Runbook">Deploy runbook</a>',
    );
    expect(storage).toContain("acme/api");
    expect(storage).toContain("<code>ABC-123</code>");
  });

  it("states no repository context rather than leaving the fact blank", () => {
    const storage = skillPageStorage({ ...artifact, fittedTo: null, sourceUrl: null });
    expect(storage).toContain("no repository context");
  });

  it("shows the source title unlinked when there is no source URL", () => {
    const storage = skillPageStorage({ ...artifact, sourceUrl: null });
    expect(storage).toContain("Deploy runbook");
    expect(storage).not.toContain(
      '<a href="https://acme.atlassian.net/wiki/spaces/ENG/pages/2/Runbook">',
    );
  });

  it("says the source was not recorded when there is no title either", () => {
    const storage = skillPageStorage({
      ...artifact,
      fittedTo: null,
      sourceUrl: null,
      sourceTitle: "",
    });
    expect(storage).toContain("not recorded");
  });
});
