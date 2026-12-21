/**
 * Confluence page helpers: pull a page id out of whatever the operator pasted,
 * and flatten Atlassian storage-format XHTML into text an LLM can extract from.
 *
 * The Forge app reads the page with app permissions, so the fondof Worker never
 * has to reach a private wiki. That is also why flattening has to happen here:
 * the remote deliberately has no Confluence credentials.
 */

const PAGE_ID_PATTERNS = [
  /\/pages\/(\d+)/i,
  /[?&]pageId=(\d+)/i,
  /\/page\/(\d+)/i,
];

/**
 * Accepts a full page URL, a URL with `?pageId=`, a `/wiki/x/` short link's
 * numeric tail, or a bare numeric id. Returns null when nothing usable is found.
 */
export function parseConfluencePageId(input: string | null | undefined): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  if (/^\d+$/.test(raw)) return raw;

  for (const pattern of PAGE_ID_PATTERNS) {
    const match = raw.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

/** True when the string parses as an http(s) URL pointing at a Confluence wiki. */
export function isConfluencePageUrl(input: string | null | undefined): boolean {
  try {
    const parsed = new URL((input ?? "").trim());
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      /\/wiki\//i.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

/**
 * Canonical page URL for provenance: origin + path, no query, hash, or trailing
 * slash. Returns null when the input is not an http(s) URL.
 */
export function normalizePageUrl(input: string | null | undefined): string | null {
  try {
    const parsed = new URL((input ?? "").trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const path = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${path}`;
  } catch {
    return null;
  }
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  rsquo: "\u2019",
  lsquo: "\u2018",
  ldquo: "\u201c",
  rdquo: "\u201d",
};

function decodeCodePoint(code: number, fallback: string): string {
  const valid =
    Number.isInteger(code) &&
    code >= 0 &&
    code <= 0x10ffff &&
    !(code >= 0xd800 && code <= 0xdfff);
  return valid ? String.fromCodePoint(code) : fallback;
}

/** Decode the entities Confluence actually emits, without a DOM dependency. */
export function decodeEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (whole, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      return decodeCodePoint(Number.parseInt(entity.slice(2), 16), whole);
    }
    if (entity.startsWith("#")) {
      return decodeCodePoint(Number.parseInt(entity.slice(1), 10), whole);
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? whole;
  });
}

/**
 * Flatten storage-format XHTML into plain text.
 *
 * Keeps prose and code, drops macros' configuration parameters (they are
 * settings, not content), collapses whitespace, and preserves the block
 * boundaries an extracting model uses to tell ideas apart.
 */
export function storageToText(storage: string | null | undefined): string {
  if (!storage) return "";

  let text = storage;
  text = text.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ");
  // Unwrap CDATA before tag stripping: `<![CDATA[…]]>` is not a tag, and a
  // naive strip deletes the code sample that lives inside it.
  text = text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  text = text.replace(/<ac:parameter\b[\s\S]*?<\/ac:parameter>/gi, " ");
  text = text.replace(/<ac:structured-macro\b[^>]*\/>/gi, " ");
  text = text.replace(/<ri:[a-zA-Z]+[^>]*\/?>/gi, " ");

  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/(p|div|li|tr|h[1-6]|blockquote|pre|table|caption)>/gi, "\n");
  text = text.replace(/<\/(td|th)>/gi, " | ");

  // Any remaining tag is markup, not prose.
  text = text.replace(/<[^>]+>/g, " ");

  text = decodeEntities(text);
  text = text.replace(/\r\n?/g, "\n");
  text = text
    .split("\n")
    .map((line) => line.replace(/[ \t\f\v\u00a0]+/g, " ").trim())
    .join("\n");
  text = text.replace(/\n{3,}/g, "\n\n");

  return text.trim();
}
