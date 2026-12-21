/**
 * Markdown → Atlassian storage format (for the Confluence skill-library page)
 * and → ADF (for the Jira issue comment).
 *
 * Generated skills are model output, so everything is escaped before any tag is
 * emitted and link targets are restricted to http(s), relative, and fragment
 * URLs. Nothing here trusts the input.
 */

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Only allow link targets that cannot execute script. */
export function safeHref(href: string): string | null {
  const trimmed = href.trim();
  if (!trimmed) return null;
  if (/^(https?:\/\/|\/|#)/i.test(trimmed)) return trimmed;
  return null;
}

const CODE_TOKEN = "\u0000code\u0000";

/**
 * Inline markdown → storage markup. Code spans are tokenised first so their
 * contents are never interpreted as emphasis or links.
 */
export function inlineToStorage(input: string): string {
  const codeSpans: string[] = [];
  let text = input.replace(/`([^`]+)`/g, (_whole, code: string) => {
    const index = codeSpans.push(`<code>${escapeHtml(code)}</code>`) - 1;
    return `${CODE_TOKEN}${index}${CODE_TOKEN}`;
  });

  text = escapeHtml(text);

  // Links: [label](href) — unsafe targets degrade to plain text. The href
  // pattern balances parentheses so `javascript:alert(1)` is consumed whole
  // instead of leaving a dangling `)` behind.
  text = text.replace(
    /\[([^\]]+)\]\(([^()\s]+(?:\([^()]*\)[^()\s]*)*)\)/g,
    (whole, label: string, href: string) => {
      const safe = safeHref(href);
      return safe ? `<a href="${escapeHtml(safe)}">${label}</a>` : label;
    },
  );

  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  text = text.replace(/(^|[\s(])_([^_\n]+)_/g, "$1<em>$2</em>");

  return text.replace(
    new RegExp(`${CODE_TOKEN}(\\d+)${CODE_TOKEN}`, "g"),
    (_whole, index: string) => codeSpans[Number(index)] ?? "",
  );
}

/**
 * Convert the skill markdown into Confluence storage XHTML.
 *
 * Deliberately small: headings, paragraphs, bullet/ordered lists, fenced code,
 * horizontal rules, and inline emphasis/links. Anything else is escaped text,
 * which is the honest failure mode for a generated artifact.
 */
export function markdownToStorage(markdown: string): string {
  const lines = (markdown ?? "").replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];

  let inCode = false;
  let codeLines: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const line of lines) {
    const fence = line.match(/^\s*```/);

    if (fence) {
      if (inCode) {
        out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
        codeLines = [];
        inCode = false;
      } else {
        closeList();
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const trimmed = line.trim();

    if (!trimmed) {
      closeList();
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1]!.length;
      out.push(`<h${level}>${inlineToStorage(heading[2]!.trim())}</h${level}>`);
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      closeList();
      out.push("<hr />");
      continue;
    }

    const bullet = trimmed.match(/^[-*+]\s+(.*)$/);
    const ordered = trimmed.match(/^\d+[.)]\s+(.*)$/);

    if (bullet || ordered) {
      const wanted: "ul" | "ol" = bullet ? "ul" : "ol";
      if (listType !== wanted) {
        closeList();
        out.push(`<${wanted}>`);
        listType = wanted;
      }
      out.push(`<li>${inlineToStorage((bullet?.[1] ?? ordered?.[1] ?? "").trim())}</li>`);
      continue;
    }

    closeList();
    out.push(`<p>${inlineToStorage(trimmed)}</p>`);
  }

  if (inCode && codeLines.length) {
    out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
  }
  closeList();

  return out.join("\n");
}

export interface AdfDoc {
  type: "doc";
  version: 1;
  content: AdfNode[];
}

interface AdfNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: AdfNode[];
  text?: string;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
}

/**
 * Jira comment body (ADF) for a published skill artifact: what was generated,
 * from where, and a link to the Confluence page holding it.
 */
export function skillCommentAdf(input: {
  title: string;
  pageUrl: string;
  skillHash: string;
  fittedTo?: string | null;
  sourceUrl?: string | null;
}): AdfDoc {
  const title = (input.title || "Untitled skill").slice(0, 200);

  const content: AdfNode[] = [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "fondof forged a skill: ", marks: [{ type: "strong" }] },
        { type: "text", text: title },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Fitted to " },
        { type: "text", text: (input.fittedTo || "no repository context").slice(0, 120) },
        { type: "text", text: ". Skill hash " },
        { type: "text", text: input.skillHash.slice(0, 12), marks: [{ type: "code" }] },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Artifact: " },
        {
          type: "text",
          text: "Confluence skill page",
          marks: [{ type: "link", attrs: { href: input.pageUrl } }],
        },
      ],
    },
  ];

  if (input.sourceUrl) {
    content.push({
      type: "paragraph",
      content: [
        { type: "text", text: "Generated from: " },
        {
          type: "text",
          text: input.sourceUrl,
          marks: [{ type: "link", attrs: { href: input.sourceUrl } }],
        },
      ],
    });
  }

  content.push({
    type: "paragraph",
    content: [
      {
        type: "text",
        text: "This skill lives in the Confluence skill library. Copy it into your agent, or apply it to this issue and record the outcome in the fondof panel.",
      },
    ],
  });

  return { type: "doc", version: 1, content };
}
