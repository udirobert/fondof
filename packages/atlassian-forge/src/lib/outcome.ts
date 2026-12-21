/**
 * Outcome receipt helpers.
 *
 * An outcome is operator-recorded: the summary says what changed, and the
 * optional evidence URL / proof line let a reviewer inspect the PR, commit,
 * CI run, or check result. Nothing here claims automatic causal verification.
 */

import type { AdfDoc } from "./markdown";
import type { SkillArtifact } from "./types";

export const MAX_OUTCOME_CHARS = 2000;
export const MAX_PROOF_CHARS = 500;

/** Validate an optional evidence URL; returns null when omitted. */
export function cleanEvidenceUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(
      "Evidence link must be a full https:// URL (for example a PR, commit, or CI run).",
    );
  }
  if (parsed.protocol !== "https:" || !parsed.hostname) {
    throw new Error(
      "Evidence link must be a full https:// URL (for example a PR, commit, or CI run).",
    );
  }
  return trimmed;
}

/** Normalize an optional one-line proof/check description. */
export function cleanProof(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, MAX_PROOF_CHARS) : null;
}

/** Jira comment body (ADF) for an operator-recorded outcome receipt. */
export function outcomeAdf(outcome: string, artifact: SkillArtifact): AdfDoc {
  const content: AdfDoc["content"] = [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Outcome recorded for ", marks: [{ type: "strong" }] },
        { type: "text", text: artifact.title },
      ],
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: outcome.slice(0, MAX_OUTCOME_CHARS) }],
    },
  ];

  if (artifact.outcomeEvidenceUrl) {
    content.push({
      type: "paragraph",
      content: [
        { type: "text", text: "Evidence: ", marks: [{ type: "strong" }] },
        {
          type: "text",
          text: artifact.outcomeEvidenceUrl,
          marks: [{ type: "link", attrs: { href: artifact.outcomeEvidenceUrl } }],
        },
      ],
    });
  }

  if (artifact.outcomeProof) {
    content.push({
      type: "paragraph",
      content: [
        { type: "text", text: "Proof: ", marks: [{ type: "strong" }] },
        { type: "text", text: artifact.outcomeProof.slice(0, MAX_PROOF_CHARS) },
      ],
    });
  }

  content.push({
    type: "paragraph",
    content: [
      {
        type: "text",
        text: `Operator-recorded receipt${
          artifact.outcomeEvidenceUrl ? " with linked evidence" : ""
        }; not automatically verified impact.`,
      },
    ],
  });

  content.push({
    type: "paragraph",
    content: [
      { type: "text", text: "Skill " },
      { type: "text", text: artifact.skillHash.slice(0, 12), marks: [{ type: "code" }] },
      ...(artifact.publishedPageUrl
        ? [
            { type: "text" as const, text: " · " },
            {
              type: "text" as const,
              text: "skill page",
              marks: [{ type: "link" as const, attrs: { href: artifact.publishedPageUrl } }],
            },
          ]
        : []),
    ],
  });

  return { type: "doc", version: 1, content };
}
