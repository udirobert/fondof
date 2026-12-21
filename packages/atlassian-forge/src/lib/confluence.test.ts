import { describe, expect, it } from "vitest";
import {
  decodeEntities,
  isConfluencePageUrl,
  normalizePageUrl,
  parseConfluencePageId,
  storageToText,
} from "./confluence";

describe("parseConfluencePageId", () => {
  it("reads the id from a normal page URL", () => {
    expect(
      parseConfluencePageId(
        "https://acme.atlassian.net/wiki/spaces/ENG/pages/123456789/Deploy+runbook",
      ),
    ).toBe("123456789");
  });

  it("reads the id from a pageId query parameter", () => {
    expect(
      parseConfluencePageId("https://acme.atlassian.net/wiki/viewpage.action?pageId=98765"),
    ).toBe("98765");
  });

  it("accepts a bare numeric id and trims whitespace", () => {
    expect(parseConfluencePageId("  42 ")).toBe("42");
  });

  it("returns null for short links it cannot resolve without a call", () => {
    expect(parseConfluencePageId("https://acme.atlassian.net/wiki/x/AbCdEf")).toBeNull();
  });

  it("returns null for empty and non-URL input", () => {
    expect(parseConfluencePageId("")).toBeNull();
    expect(parseConfluencePageId(undefined)).toBeNull();
    expect(parseConfluencePageId("deploy runbook")).toBeNull();
  });
});

describe("isConfluencePageUrl", () => {
  it("accepts wiki URLs", () => {
    expect(isConfluencePageUrl("https://acme.atlassian.net/wiki/spaces/ENG/pages/1/x")).toBe(true);
  });

  it("rejects other sites and junk", () => {
    expect(isConfluencePageUrl("https://example.com/pages/1")).toBe(false);
    expect(isConfluencePageUrl("javascript:alert(1)")).toBe(false);
    expect(isConfluencePageUrl("")).toBe(false);
  });
});

describe("normalizePageUrl", () => {
  it("drops query, hash, and trailing slash", () => {
    expect(normalizePageUrl("https://acme.atlassian.net/wiki/spaces/ENG/pages/1/Title/?x=1#h")).toBe(
      "https://acme.atlassian.net/wiki/spaces/ENG/pages/1/Title",
    );
  });

  it("returns null for non-http input", () => {
    expect(normalizePageUrl("ftp://acme.atlassian.net/wiki")).toBeNull();
    expect(normalizePageUrl("not a url")).toBeNull();
  });
});

describe("storageToText", () => {
  it("keeps prose and splits blocks", () => {
    const storage =
      "<h2>Rollout lesson</h2><p>Deploy behind a flag.</p><ul><li>Flag first</li><li>Then ramp</li></ul>";
    expect(storageToText(storage)).toBe(
      "Rollout lesson\nDeploy behind a flag.\nFlag first\nThen ramp",
    );
  });

  it("keeps code block content", () => {
    const storage =
      '<ac:structured-macro ac:name="code"><ac:plain-text-body><![CDATA[if (!flag) return;]]></ac:plain-text-body></ac:structured-macro>';
    expect(storageToText(storage)).toContain("if (!flag) return;");
  });

  it("drops macro configuration parameters", () => {
    const storage =
      '<ac:structured-macro ac:name="code"><ac:parameter ac:name="language">ts</ac:parameter><ac:plain-text-body><![CDATA[const a = 1;]]></ac:plain-text-body></ac:structured-macro>';
    const text = storageToText(storage);
    expect(text).toContain("const a = 1;");
    expect(text).not.toContain("language");
    expect(text).not.toContain("ts");
  });

  it("removes scripts, styles, and unresolved page references", () => {
    const text = storageToText(
      '<script>alert("x")</script><style>.a{}</style><p>See <ri:page ri:content-title="Other"/> for more.</p>',
    );
    expect(text).not.toContain("alert");
    expect(text).not.toContain(".a{}");
    expect(text).toBe("See for more.");
  });

  it("decodes entities produced by Confluence", () => {
    expect(storageToText("<p>a &amp; b &lt;c&gt; &#8212; d&nbsp;e</p>")).toBe("a & b <c> — d e");
  });

  it("collapses runs of blank lines and returns empty for no input", () => {
    expect(storageToText("<p>a</p><p></p><p></p><p>b</p>")).toBe("a\n\nb");
    expect(storageToText("")).toBe("");
    expect(storageToText(undefined)).toBe("");
  });
});

describe("decodeEntities", () => {
  it("decodes named, decimal, and hex entities", () => {
    expect(decodeEntities("&amp;&#65;&#x42;&hellip;")).toBe("&AB…");
  });

  it("leaves unknown entities alone", () => {
    expect(decodeEntities("&nosuchentity;")).toBe("&nosuchentity;");
  });

  it("leaves out-of-range numeric entities alone instead of throwing", () => {
    expect(decodeEntities("&#99999999; &#x110000; &#xD800; &amp;")).toBe(
      "&#99999999; &#x110000; &#xD800; &",
    );
  });
});
