import { describe, expect, it } from "vitest";
import { escapeHtml, inlineToStorage, markdownToStorage, safeHref, skillCommentAdf } from "./markdown";

describe("escapeHtml", () => {
  it("escapes the characters that could break out of markup", () => {
    expect(escapeHtml(`<img src=x onerror="a&b">`)).toBe(
      "&lt;img src=x onerror=&quot;a&amp;b&quot;&gt;",
    );
  });
});

describe("safeHref", () => {
  it("allows http, https, relative, and fragment links", () => {
    expect(safeHref("https://example.com/a")).toBe("https://example.com/a");
    expect(safeHref("http://example.com")).toBe("http://example.com");
    expect(safeHref("/wiki/spaces/ENG")).toBe("/wiki/spaces/ENG");
    expect(safeHref("#section")).toBe("#section");
  });

  it("rejects script-bearing targets", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("data:text/html;base64,PHNjcmlwdD4=")).toBeNull();
    expect(safeHref("  ")).toBeNull();
  });
});

describe("markdownToStorage", () => {
  it("renders the skill's own section shape", () => {
    const storage = markdownToStorage(
      [
        "# Deploy safety",
        "",
        "## Context",
        "Ramp behind a flag.",
        "",
        "## Guidance",
        "- Flag first",
        "- Then ramp",
        "",
        "## Anti-patterns",
        "1. Big bang deploy",
      ].join("\n"),
    );

    expect(storage).toContain("<h1>Deploy safety</h1>");
    expect(storage).toContain("<h2>Context</h2>");
    expect(storage).toContain("<p>Ramp behind a flag.</p>");
    expect(storage).toContain("<ul>\n<li>Flag first</li>\n<li>Then ramp</li>\n</ul>");
    expect(storage).toContain("<ol>\n<li>Big bang deploy</li>\n</ol>");
  });

  it("fences code without interpreting its contents", () => {
    const storage = markdownToStorage(
      ["## Guidance", "```ts", "const x = a < b && c > d;", "```"].join("\n"),
    );
    expect(storage).toContain("<pre><code>const x = a &lt; b &amp;&amp; c &gt; d;</code></pre>");
  });

  it("escapes raw HTML in prose instead of passing it through", () => {
    const storage = markdownToStorage("Use <script>alert(1)</script> never.");
    expect(storage).not.toContain("<script>");
    expect(storage).toContain("&lt;script&gt;");
  });

  it("downgrades unsafe links to their label", () => {
    const storage = markdownToStorage("See [the runbook](javascript:alert(1)).");
    expect(storage).not.toContain("javascript:");
    expect(storage).toContain("<p>See the runbook.</p>");
  });

  it("keeps safe links, emphasis, and inline code", () => {
    const storage = markdownToStorage(
      "**Bold** and *soft* with `npm run check` per [docs](https://example.com/x).",
    );
    expect(storage).toContain("<strong>Bold</strong>");
    expect(storage).toContain("<em>soft</em>");
    expect(storage).toContain("<code>npm run check</code>");
    expect(storage).toContain('<a href="https://example.com/x">docs</a>');
  });

  it("closes an unterminated code fence rather than dropping content", () => {
    const storage = markdownToStorage("```\nconst y = 2;");
    expect(storage).toContain("<pre><code>const y = 2;</code></pre>");
  });

  it("returns empty output for empty input", () => {
    expect(markdownToStorage("")).toBe("");
  });
});

describe("inlineToStorage", () => {
  it("does not interpret markdown inside code spans", () => {
    expect(inlineToStorage("`a **b** c`")).toBe("<code>a **b** c</code>");
  });
});

describe("skillCommentAdf", () => {
  it("builds a valid ADF doc linking the artifact and source", () => {
    const adf = skillCommentAdf({
      title: "Deploy safety",
      pageUrl: "https://acme.atlassian.net/wiki/spaces/ENG/pages/1/Skill",
      skillHash: "abcdef0123456789",
      fittedTo: "acme/api",
      sourceUrl: "https://acme.atlassian.net/wiki/spaces/ENG/pages/2/Runbook",
    });

    expect(adf.type).toBe("doc");
    expect(adf.version).toBe(1);

    const json = JSON.stringify(adf);
    expect(json).toContain("Deploy safety");
    expect(json).toContain("acme/api");
    expect(json).toContain('"href":"https://acme.atlassian.net/wiki/spaces/ENG/pages/1/Skill"');
    expect(json).toContain("abcdef012345");
  });

  it("omits the source paragraph when there is no source URL", () => {
    const adf = skillCommentAdf({ title: "x", pageUrl: "https://a/wiki/1", skillHash: "h" });
    expect(JSON.stringify(adf)).not.toContain("Generated from");
    expect(JSON.stringify(adf)).toContain("no repository context");
  });
});
