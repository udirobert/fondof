/**
 * Argument handling for Rovo actions.
 *
 * Kept free of @forge imports so it can be unit tested directly. The Rovo
 * contract passes the declared `inputs` at the top level of the payload plus a
 * `context` object describing where the user invoked the action, so every
 * action has to reconcile the two: the LLM can invent or omit an input, but the
 * context is filled in deterministically by Atlassian.
 *
 * Note: nothing here is an authorization check. Actions run as the app; the
 * Atlassian APIs we then call enforce the app's own access.
 */

export const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]*-\d+$/;

export interface ActionContext {
  cloudId?: string;
  moduleKey?: string;
  jira?: {
    url?: unknown;
    issueKey?: unknown;
    projectKey?: unknown;
  };
  confluence?: {
    contentId?: unknown;
    url?: unknown;
    resourceType?: unknown;
  };
}

export interface ActionPayload {
  issueKey?: unknown;
  pageUrl?: unknown;
  repo?: unknown;
  outcome?: unknown;
  evidenceUrl?: unknown;
  proof?: unknown;
  context?: ActionContext;
}

function asTrimmed(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Canonical browse URL for the current Jira issue, when context provides one. */
export function actionIssueUrl(payload: ActionPayload | null | undefined): string | null {
  const raw = asTrimmed(payload?.context?.jira?.url);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!/\/browse\/[A-Za-z][A-Za-z0-9_]*-\d+(?:[/?#]|$)/.test(url.pathname)) return null;
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

/** Pull an issue key out of a Jira browse URL (`…/browse/ABC-123`). */
export function extractIssueKeyFromUrl(url: unknown): string | null {
  const raw = asTrimmed(url);
  if (!raw) return null;

  let path = raw;
  try {
    path = new URL(raw).pathname;
  } catch {
    // Not a URL; fall through and scan the string as-is.
  }

  const match = /(?:^|\/)browse\/([A-Za-z][A-Za-z0-9_]*-\d+)(?:[/?#]|$)/.exec(path);
  if (!match?.[1]) return null;
  const key = match[1].toUpperCase();
  return ISSUE_KEY_RE.test(key) ? key : null;
}

/**
 * Resolve the issue this action should act on.
 *
 * The Jira context is deterministic, while an `issueKey` input can be supplied
 * by a model from a list or an earlier message. So context wins when present,
 * and an explicit input that contradicts it fails closed instead of writing to
 * the wrong issue. An explicit input is still accepted when there is no issue
 * in context (for example a chat started from a list view). Throws rather than
 * guessing.
 */
export function actionIssueKey(payload: ActionPayload | null | undefined): string {
  // Jira keys are uppercase; people and models type them in either case.
  const fromInput = asTrimmed(payload?.issueKey).toUpperCase();
  const fromInputValid = ISSUE_KEY_RE.test(fromInput) ? fromInput : "";

  const jira = payload?.context?.jira;
  const fromContextKey = asTrimmed(jira?.issueKey).toUpperCase();
  const fromContext = ISSUE_KEY_RE.test(fromContextKey)
    ? fromContextKey
    : extractIssueKeyFromUrl(jira?.url) ?? "";

  if (fromInputValid && fromContext && fromInputValid !== fromContext) {
    throw new Error(
      `Issue mismatch: this action was invoked from ${fromContext}, but issueKey says ${fromInputValid}. Omit issueKey to use the current issue, or run this action from the intended issue.`,
    );
  }
  if (fromContext) return fromContext;
  if (fromInputValid) return fromInputValid;

  throw new Error(
    "No Jira issue in context. Pass an issue key like ABC-123, or run this action from an issue.",
  );
}

/**
 * Resolve which Confluence page to read.
 *
 * A page URL/input wins. Otherwise fall back to the page the user is looking at
 * (the context `contentId`), which is how "forge a skill from this page" works
 * without the agent having to be told an id.
 */
export function actionPageSource(payload: ActionPayload | null | undefined): {
  pageUrl: string | null;
  contentId: string | null;
} {
  const pageUrl = asTrimmed(payload?.pageUrl);
  const contentId = asTrimmed(payload?.context?.confluence?.contentId);
  return {
    pageUrl: pageUrl || null,
    contentId: contentId || null,
  };
}

/**
 * Actions return data to an LLM, so the skill body is bounded. The full text
 * stays in Confluence; the agent gets enough to answer and is told when it was
 * cut.
 */
export function boundMarkdown(
  markdown: string,
  maxChars = 20_000,
): { markdown: string; truncated: boolean } {
  if (markdown.length <= maxChars) return { markdown, truncated: false };
  return {
    markdown: `${markdown.slice(0, maxChars)}\n\n[truncated: ${markdown.length - maxChars} more characters are on the skill page]`,
    truncated: true,
  };
}
