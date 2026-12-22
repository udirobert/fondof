---
name: fondof-confluence-skill
description: Turn a Confluence page into a repository-fitted agent skill for a Jira issue, publish it to the Confluence skill library, and record what applying it actually changed. Use when a user wants to reuse documented team knowledge as a repeatable skill tied to a work item.
allowed-tools: forge-skill publish-skill record-outcome
---

# Forging a skill from Confluence knowledge

Use this skill when someone wants the knowledge on a Confluence page turned into
something an agent can follow on a Jira issue — a skill, not a summary — and,
optionally, wants it published to the team's Confluence skill library and the
result recorded on the issue.

The three tools are one workflow and share state per Jira issue key. Run them in
this order; each one depends on the previous step having happened.

## Current issue anchoring (highest priority)

When invoked from a Jira issue, the Jira context names the current issue. Omit
`issueKey` on every call so the action uses that context. Never choose an issue
from a list, search result, recent issues, or earlier conversation. If no issue
is in context (for example a chat started from a list view), ask for the issue
key or URL before calling any tool. After each call, verify the returned
`issueKey` matches the current issue; if it differs, stop and report the
mismatch. The action itself rejects a conflicting `issueKey` with "Issue
mismatch" instead of writing to the wrong issue.

## 1. `forge-skill` — read the page, forge the skill

Call it when the user has a Confluence page and either names a Jira issue or is
already looking at one.

Inputs:

- `pageUrl` — full Confluence page URL. Omit only when the user is viewing the
  page they mean; the page id is then taken from the Confluence context.
- `issueKey` — e.g. `ABC-123`. Omit when the user is on the issue; the key comes
  from the Jira context or the `/browse/…` URL. Do not pass a key copied from a
  list or from another issue: if it conflicts with the context, the action fails
  with "Issue mismatch". If you see that error, report it and ask the user to
  confirm the current issue; retry from the intended issue or omit `issueKey`.
- `repo` — `owner/name`. Ask for it when the user cares that the skill matches an
  actual codebase. Omit to forge a repository-agnostic skill.

Never invent an issue key or page id. If none can be resolved the tool throws:
"Name a Confluence page (full URL) or run this action while viewing the page you
want to use." Ask the user for the page instead of guessing.

Response fields: `title`, `skillName`, `skillHash`, `fittedTo`, `sourcePage`,
`installPath`, `preview`, `truncated`, `issueUrl`, `next`.

- Lead with the artifact-first summary: title, `Fitted to` (or "No repository
  context"), `skillName`, `skillHash`, and `installPath`. Same labels as the
  Jira panel.
- `preview` is the exact portable SKILL.md (frontmatter + body) the panel shows.
  **Show a preview/toggle or short excerpt instead of dumping the whole block
  into chat by default**, and get agreement before publishing.
- `truncated: true` means the preview was cut at the display limit; the stored
  artifact is complete and publishing uses the full text.
- `fittedTo` is the repository the fit used, or `null` when none was given.
- `issueUrl` links back to the Jira issue context when available.

Common failures and what to tell the user:

- "That link does not contain a page id" / "not a Confluence page URL in this
  site" — ask for the full page URL.
- "Confluence page … could not be read (HTTP …)" — the app cannot see that page;
  check page permissions.
- "… has no readable body" — the page is empty or is all macros.
- "fondof could not forge this skill: …" — the remote worker rejected the
  request; the message carries the reason (for example a forge quota limit).
  Report it as-is; do not retry in a loop.

## 2. `publish-skill` — write it into the skill library

Call it only after the user has seen the forged skill and asked for it to be
published.

Input: `issueKey` (same resolution rules as above).

It creates a Confluence page in the configured skill space, then comments the
link on the Jira issue in the same call. Response: `alreadyPublished`, `pageUrl`,
`publishTarget`, `handoff` (`skillName`, `installPath`, `prompt`), `note`,
`issueUrl`.

- Confirm the publish target (Confluence skill library page + issue comment),
  the issue key, and the `pageUrl` to the user.
- After publishing, show the **Apply in your agent** checklist: save SKILL.md
  at `handoff.installPath`, then use `handoff.prompt` as the starter prompt.
- `alreadyPublished: true` means the issue's skill was published earlier and the
  existing page is unchanged. Say so rather than implying a new page.
- "Forge a skill on this issue first" — run `forge-skill` before this tool.
- "SKILL_SPACE_KEY is not configured" — the app admin must set that Forge
  variable; report it, do not work around it.
- "The skill was saved, but the Jira comment failed" — the page exists; the
  comment did not. Give the user `pageUrl` if you have it and note the comment
  failure.

## 3. `record-outcome` — say what actually changed

Call it after the change has been made and checked, when the user can describe
the result. This is an `UPDATE` action, so automation-triggered agents will not
invoke it; a person drives this step.

Inputs: `issueKey`, `outcome` (required) — one or two sentences naming the
change, not the intent — plus optional `evidenceUrl` (full https link to a PR,
commit, or CI run) and `proof` (one-line test/check result).

It comments an operator-recorded receipt on the Jira issue and returns
`outcomeRecordedAt`, `evidenceUrl`, `proof`, `skillPage`, `receiptType`,
`note`, and `issueUrl`. Label it `Receipt recorded` / `Operator-recorded` as
the panel does, and state that linked evidence is for review, not automatically
verified impact. Never invent an evidence URL or test result; omit the optional
fields when the user has not provided real evidence.

- "Describe the outcome in a sentence first" — the text was under three
  characters; ask for a real description.
- "Forge a skill on this issue first" — there is no artifact for that issue yet.

## Boundaries

- These tools act as the installed app. They cannot see pages or issues the app
  cannot see, and no amount of prompting changes that.
- Do not claim a forged skill has been registered as a Rovo skill. Forged
  artifacts are Confluence pages; only the app's bundled skill is a `rovo:skill`
  module.
- A conflicting `issueKey` input is rejected against the Jira context. Never
  work around "Issue mismatch" by switching to another issue presented in a
  list; ask the user which issue they are on.
- Do not publish or record an outcome the user has not agreed to. Forging alone
  is safe and reversible; the other two write to Confluence and Jira.
- A recorded receipt is operator-recorded with optional evidence for review; it
  is not automatically verified causal impact.
