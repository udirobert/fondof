# External-agent proof: the forged skill is portable and actually loaded

On 2026-12-21, we tested whether a runtime-forged artifact from fondof can be
consumed by an agent **outside Atlassian**, not just described in a story.

## Setup

- **Forged artifact:** Confluence page 4325380, *Skill — Clearly Document the
  Environment and Use Complete Sentences for Bug Reporting* (skill hash
  `c9133ff288cb`, fitted to `udirobert/fondof`, forged on CLSD-9).
- **How it was obtained:** fetched from the live Confluence page and saved
  verbatim as the project skill
  `.claude/skills/clearly-document-the-environment-and-use-complete-sente/SKILL.md`.
- **Fixture:** a small `decodeEntities` bug using the malformed-numeric-entity
  failure that PR #1 fixed, with one existing valid-entity test.
- **Agent:** Claude Code 2.1.331, `sonnet`, `--setting-sources project` (so only
  the fixture's project skills were available; user/local skills were excluded),
  `--output-format stream-json --verbose`.
- **Same prompt for both runs:** fix the malformed out-of-range and surrogate
  numeric-entity crash, add regression tests, run them, and write `BUG_REPORT.md`
  so another engineer can reproduce and verify the fix, following the team's
  documented bug reporting practice.

## Result

| Check | Without skill | With forged skill |
|---|---|---|
| Bug fixed and regression tests | 6/6 pass; 4 failed against the original buggy code | 6/6 pass; 4 failed against the original buggy code |
| Skill loading | No skill available; agent searched the repo, found no practice, and said its report format "is a guess" | Agent called `Skill({"skill":"clearly-document-the-environment-and-use-complete-sente"})` |
| Environment fields in `BUG_REPORT.md` | OS, Node.js, vitest (no Browser field) | `OS: darwin (Darwin 27.2.0)`, `Browser: Not applicable (server-side)`, `Node.js: v26.13.0`, `vitest: 4.1.10` — the exact fields from the forged `getEnvironmentInfo()` guidance |
| Report style | Complete sentences; guessed structure | Complete sentences; explicitly applied the forged guidance and anti-patterns |

The with-skill run's earliest failure against the original code was
`RangeError: Invalid code point 1114112`.

## Honest boundary

Both agents fixed the bug and wrote useful reports. The measured difference is
**which practice the agent loaded and applied**, not the bug-fix quality and not
automatic causal impact. This is a local operator-run reproduction, captured in
Claude Code's stream-json transcripts, and complements the operator-recorded
Jira receipt on CLSD-9 → merged PR #1.

## Reproduce

The fixture, forged `SKILL.md`, logs, and generated reports are in the
git-ignored `.tmp/skill-proof/` directory for this session. The proof card is
[`codegeist-assets/16-external-agent-proof.png`](codegeist-assets/16-external-agent-proof.png).
