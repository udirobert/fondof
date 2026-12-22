import { describe, expect, it } from "vitest";
import {
  actionIssueKey,
  actionIssueUrl,
  actionPageSource,
  boundMarkdown,
  extractIssueKeyFromUrl,
} from "./actions-args";

describe("actionIssueKey", () => {
  it("uses the context issue when the input agrees with it", () => {
    expect(actionIssueKey({ issueKey: " cd-34 ", context: { jira: { issueKey: "CD-34" } } })).toBe(
      "CD-34",
    );
  });

  it("refuses an input issue that conflicts with the current Jira issue", () => {
    expect(() =>
      actionIssueKey({ issueKey: "AB-12", context: { jira: { issueKey: "CD-34" } } }),
    ).toThrow(/Issue mismatch: this action was invoked from CD-34, but issueKey says AB-12/);
    expect(() =>
      actionIssueKey({
        issueKey: "AB-12",
        context: { jira: { url: "https://tenant.atlassian.net/browse/CD-34" } },
      }),
    ).toThrow(/Issue mismatch/);
  });

  it("accepts an explicit input when there is no issue in context", () => {
    expect(actionIssueKey({ issueKey: " ab-12 " })).toBe("AB-12");
  });

  it("falls back to the Jira context issue key when the input is missing or junk", () => {
    expect(actionIssueKey({ context: { jira: { issueKey: "CD-34" } } })).toBe("CD-34");
    expect(actionIssueKey({ issueKey: "not an issue", context: { jira: { issueKey: "CD-34" } } })).toBe(
      "CD-34",
    );
  });

  it("derives the key from the context URL when only the URL is present", () => {
    expect(
      actionIssueKey({
        context: { jira: { url: "https://tenant.atlassian.net/browse/PROJ-123?focus=1" } },
      }),
    ).toBe("PROJ-123");
  });

  it("explains what to do instead of guessing", () => {
    expect(() => actionIssueKey({})).toThrow(/Pass an issue key like ABC-123/);
    expect(() => actionIssueKey(null)).toThrow(/No Jira issue in context/);
  });
});

describe("actionIssueUrl", () => {
  it("returns the canonical browse URL for the current issue", () => {
    expect(
      actionIssueUrl({
        context: { jira: { url: "https://tenant.atlassian.net/browse/CD-34?focus=1" } },
      }),
    ).toBe("https://tenant.atlassian.net/browse/CD-34");
  });

  it("returns null when the context URL is missing or not an issue browse URL", () => {
    expect(actionIssueUrl({})).toBeNull();
    expect(actionIssueUrl({ context: { jira: { url: "https://tenant.atlassian.net/jira/for-you" } } })).toBeNull();
    expect(actionIssueUrl({ context: { jira: { url: "javascript:alert(1)" } } })).toBeNull();
  });
});

describe("extractIssueKeyFromUrl", () => {
  it("handles browse URLs, trailing paths and bare strings", () => {
    expect(extractIssueKeyFromUrl("https://t.atlassian.net/browse/abc_1-9")).toBe("ABC_1-9");
    expect(extractIssueKeyFromUrl("/browse/XY-7/board")).toBe("XY-7");
    expect(extractIssueKeyFromUrl("browse/XY-7")).toBe("XY-7");
  });

  it("rejects URLs and strings without a valid key", () => {
    expect(extractIssueKeyFromUrl("https://t.atlassian.net/browse/123")).toBeNull();
    expect(extractIssueKeyFromUrl("https://t.atlassian.net/wiki/pages/42")).toBeNull();
    expect(extractIssueKeyFromUrl(undefined)).toBeNull();
  });
});

describe("actionPageSource", () => {
  it("uses the supplied page URL when present", () => {
    expect(
      actionPageSource({
        pageUrl: " https://t.atlassian.net/wiki/spaces/ENG/pages/42/Title ",
        context: { confluence: { contentId: "99" } },
      }),
    ).toEqual({
      pageUrl: "https://t.atlassian.net/wiki/spaces/ENG/pages/42/Title",
      contentId: "99",
    });
  });

  it("falls back to the page the user is viewing", () => {
    expect(actionPageSource({ context: { confluence: { contentId: "99" } } })).toEqual({
      pageUrl: null,
      contentId: "99",
    });
  });

  it("returns nothing when neither source exists and never invents an id", () => {
    expect(actionPageSource({ context: {} })).toEqual({ pageUrl: null, contentId: null });
    expect(actionPageSource(undefined)).toEqual({ pageUrl: null, contentId: null });
  });
});

describe("boundMarkdown", () => {
  it("passes short bodies through untouched", () => {
    expect(boundMarkdown("# Skill", 100)).toEqual({ markdown: "# Skill", truncated: false });
  });

  it("bounds long bodies and says how much was withheld", () => {
    const result = boundMarkdown("x".repeat(150), 100);
    expect(result.truncated).toBe(true);
    expect(result.markdown.startsWith("x".repeat(100))).toBe(true);
    expect(result.markdown).toContain("50 more characters are on the skill page");
    expect(result.markdown).not.toContain("x".repeat(101));
  });
});
