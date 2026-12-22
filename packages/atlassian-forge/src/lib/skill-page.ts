/**
 * Confluence skill-library page template.
 *
 * A forged artifact is only useful if someone can adopt it. The published page
 * is therefore shaped like a template: the metadata a reader needs to judge the
 * skill, a single copyable `SKILL.md` block, adoption steps, and the rendered
 * body for reading.
 *
 * The skill markdown is model output, so the block is built from the artifact's
 * *metadata* (title, source, repo, hash, dates) around the escaped body — never
 * by trusting the model to produce valid YAML frontmatter.
 */

import { escapeHtml, markdownToStorage, safeHref } from "./markdown";
import type { SkillArtifact } from "./types";

/** Longest skill name Rovo allows, reserving room for the app tag prefix. */
const MAX_SKILL_NAME = 55;

const FALLBACK_SKILL_NAME = "fondof-skill";

/**
 * A valid skill directory/skill name from an artifact title.
 *
 * Lowercase letters, digits, and single hyphens only; no leading or trailing
 * hyphen; ≤55 characters. Falls back to a stable name rather than emitting an
 * empty or invalid one when a title is all punctuation or non-Latin script.
 */
export function skillName(title: string): string {
  const slug = (title ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SKILL_NAME)
    .replace(/-+$/g, "");

  return slug || FALLBACK_SKILL_NAME;
}

/** One-line description the adopting agent uses to decide when to load the skill. */
export function skillDescription(artifact: SkillArtifact): string {
  const repo = artifact.fittedTo?.trim() || "general engineering work";
  const source = artifact.sourceTitle?.trim() || "Confluence knowledge";

  return `${artifact.title || "Forged skill"}: reusable guidance forged from ${source}, fitted to ${repo}. Use when a task needs this team's documented practice instead of a generic answer.`
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1024);
}

/** Strip the generator's HTML-comment preamble, which is not valid frontmatter. */
export function stripPreamble(markdown: string): string {
  return (markdown ?? "").replace(/^\s*<!--[\s\S]*?-->\s*/, "");
}

/** Strip YAML frontmatter so an adopted skill never carries two blocks. */
function stripFrontmatter(markdown: string): string {
  return markdown.replace(/^\s*---\n[\s\S]*?\n---\s*\n?/, "");
}

/** The artifact body as it should appear inside SKILL.md. */
export function skillBody(artifact: SkillArtifact): string {
  return stripFrontmatter(stripPreamble(artifact.markdown)).trim();
}

function yamlString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\s+/g, " ").trim()}"`;
}

/**
 * The complete, portable SKILL.md: deterministic frontmatter plus the body.
 * Anyone can save this as `<name>/SKILL.md` and the skill is adoptable.
 */
export function skillMarkdown(artifact: SkillArtifact): string {
  const frontmatter = [
    "---",
    `name: ${yamlString(skillName(artifact.title))}`,
    `description: ${yamlString(skillDescription(artifact))}`,
    "metadata:",
    `  source: ${yamlString(artifact.sourceUrl ?? artifact.sourceTitle ?? "")}`,
    `  fitted_to: ${yamlString(artifact.fittedTo ?? "general")}`,
    `  issue_key: ${yamlString(artifact.issueKey)}`,
    `  skill_hash: ${yamlString(artifact.skillHash)}`,
    `  forged_at: ${yamlString(artifact.generatedAt)}`,
    "---",
  ].join("\n");

  return `${frontmatter}\n\n${skillBody(artifact)}\n`;
}

/**
 * Post-publish handoff: where the portable file goes and a starter prompt tied
 * to this issue, so applying the skill is a concrete next action rather than a
 * dead end after publishing.
 */
export interface AgentHandoff {
  skillName: string;
  installPath: string;
  prompt: string;
}

export function agentHandoff(artifact: SkillArtifact): AgentHandoff {
  const name = skillName(artifact.title);
  const repo = artifact.fittedTo?.trim();
  const source = artifact.sourceTitle?.trim() || "our Confluence page";
  const prompt = [
    `Use the "${name}" skill (from ${source}) for ${artifact.issueKey}${repo ? ` in ${repo}` : ""}.`,
    ...(artifact.publishedPageUrl ? [`Published copy: ${artifact.publishedPageUrl}.`] : []),
    `Apply its guidance, then record what changed and the proof on ${artifact.issueKey}.`,
  ].join(" ");

  return {
    skillName: name,
    installPath: `${name}/SKILL.md`,
    prompt,
  };
}

/**
 * Panel response shape. The portable SKILL.md is built by the same
 * `skillMarkdown` function that feeds the published Confluence page, so the
 * panel preview and copy action never drift from the real artifact.
 */
export function panelPayload(artifact: SkillArtifact | null): {
  artifact: SkillArtifact | null;
  portableMarkdown: string | null;
  handoff: AgentHandoff | null;
} {
  return {
    artifact,
    portableMarkdown: artifact ? skillMarkdown(artifact) : null,
    handoff: artifact ? agentHandoff(artifact) : null,
  };
}

/**
 * Wrap text in CDATA, splitting any `]]>` so the storage document stays valid.
 * Without this, a skill that documents CDATA itself would break the page.
 */
function cdata(value: string): string {
  return `<![CDATA[${value.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

function tableRow(label: string, value: string): string {
  return `<tr><th>${escapeHtml(label)}</th><td>${value}</td></tr>`;
}

/**
 * Full storage-format body for the published skill page.
 *
 * Order is deliberate: what this is, the facts needed to judge it, the copyable
 * block, how to adopt it, then the readable body and provenance.
 */
export function skillPageStorage(artifact: SkillArtifact): string {
  const name = skillName(artifact.title);
  const block = skillMarkdown(artifact);
  const sourceHref = artifact.sourceUrl ? safeHref(artifact.sourceUrl) : null;

  const rows = [
    tableRow("Skill name", `<code>${escapeHtml(name)}</code>`),
    tableRow(
      "Fitted to",
      escapeHtml(artifact.fittedTo?.trim() || "no repository context"),
    ),
    tableRow("Jira issue", `<code>${escapeHtml(artifact.issueKey)}</code>`),
    tableRow("Skill hash", `<code>${escapeHtml(artifact.skillHash.slice(0, 12))}</code>`),
    tableRow("Forged at", escapeHtml(artifact.generatedAt)),
    tableRow(
      "Source page",
      sourceHref
        ? `<a href="${escapeHtml(sourceHref)}">${escapeHtml(artifact.sourceTitle || "source")}</a>`
        : escapeHtml(artifact.sourceTitle || "not recorded"),
    ),
  ].join("");

  const adoptSteps = [
    `<li>Create a directory named <code>${escapeHtml(name)}</code>.</li>`,
    `<li>Save the block above as <code>${escapeHtml(name)}/SKILL.md</code>. The <code>name</code> in the frontmatter must match the directory.</li>`,
    "<li>Forge/Rovo: put it under <code>skills/</code>, declare a <code>rovo:skill</code> module whose <code>source.dir</code> points at it, and list any <code>action</code> keys it calls under <code>dependencies.tools</code> and <code>allowed-tools</code>.</li>",
    "<li>Any other agent: drop the directory into its skills directory. The description is what the agent uses to decide when to load it, so keep it.</li>",
    "<li>Rovo does not run scripts shipped in a skill directory, so keep the instructions declarative.</li>",
  ].join("");

  return [
    "<p>This page is an adoption-ready template of a fondof skill artifact. The <strong>SKILL.md</strong> block below is the whole skill: copy it into a skill directory and it works in any agent that reads the Agent Skills format.</p>",
    "<h2>Skill metadata</h2>",
    `<table><tbody>${rows}</tbody></table>`,
    "<h2>SKILL.md</h2>",
    `<p>Copy this block into <code>${escapeHtml(name)}/SKILL.md</code>.</p>`,
    `<ac:structured-macro ac:name="code"><ac:parameter ac:name="language">markdown</ac:parameter><ac:parameter ac:name="title">SKILL.md</ac:parameter><ac:plain-text-body>${cdata(block)}</ac:plain-text-body></ac:structured-macro>`,
    "<h2>How to adopt this skill</h2>",
    `<ol>${adoptSteps}</ol>`,
    "<h2>Skill body</h2>",
    markdownToStorage(skillBody(artifact)),
    "<h2>Provenance</h2>",
    `<p>Forged by fondof for ${escapeHtml(artifact.issueKey)}${
      artifact.fittedTo ? ` and fitted to ${escapeHtml(artifact.fittedTo)}` : ""
    }. Skill hash <code>${escapeHtml(artifact.skillHash)}</code>. Applying it is only half the loop: record what actually changed on the issue.</p>`,
  ].join("\n");
}
