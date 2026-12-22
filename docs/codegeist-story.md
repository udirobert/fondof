**fondof turns team practices written in Confluence into a repo-fitted, portable agent skill — then closes the loop in Jira with an evidence-backed outcome receipt.**

**Why not just use Rovo Studio?** Rovo Studio creates tenant-bound instructions for Rovo. fondof produces a durable `SKILL.md` artifact: read from a Confluence practice, fitted to a named repository, published into the Confluence skill library with provenance, linked on the Jira issue in one click, and recorded with an evidence-backed receipt. The same actions are reusable from Rovo agents and MCP clients; the artifact itself travels into Claude Code, Cursor, Codex, or any Agent Skills-compatible agent.

**Proof in one line:** fresh issue CLSD-9 → forged skill `c9133ff288cb` → [ENGS page 4325380](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4325380/Skill+Clearly+Document+the+Environment+and+Use+Complete+Sentences+for+Bug+Reporting) → merged [PR #1](https://github.com/udirobert/fondof/pull/1) (`befca39`) with a regression test that failed before (`RangeError: Invalid code point 99999999`) and passed after → evidence-backed receipt on the Jira issue. Then we installed that exact forged `SKILL.md` as a Claude Code project skill: Claude Code explicitly invoked the Skill tool and followed the skill's environment fields, while the baseline agent had to guess the format.

**Updated film (2:29, includes the v3.3 proof):** https://youtu.be/sTz__BzpdgM — the original 95-second live loop, followed by the guided panel + receipt, CLSD-9 → PR #1, and the external-agent proof. Screenshots: `15-worked-pr-receipt.png` and `16-external-agent-proof.png` in the gallery.

## Proof 1 — worked application: skill → PR → red→green test (CLSD-9)

On fresh issue CLSD-9, the panel forged *Clearly Document the Environment and Use Complete Sentences for Bug Reporting* (`c9133ff288cb`) from ENGS 2523148 and published [ENGS page 4325380](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4325380/Skill+Clearly+Document+the+Environment+and+Use+Complete+Sentences+for+Bug+Reporting). The outcome receipt links [PR #1](https://github.com/udirobert/fondof/pull/1) (merged `befca39`) with proof that the focused regression test failed before (`RangeError: Invalid code point 99999999`) and passed after; the PR branch suite was 290/38, and the repo suite is 328/41 after the panel, receipt, Rovo issue-context, panel-view, and action-result contract tests. The real fix keeps malformed out-of-range and surrogate numeric entities from crashing Confluence page reads. The v3.9.0 panel shows the portable artifact, single-rail progress, post-publish agent handoff with a wrapped starter prompt, and structured receipt with descriptive evidence labels; screenshots: `15-worked-pr-receipt.png`, `17-portable-skill-preview.png`, and `18-prefilled-receipt-edit.png`.

## Proof 2 — external agent loaded the forged skill

The forged artifact is not just stored inside Atlassian. We saved the exact `SKILL.md` from ENGS page 4325380 as a Claude Code project skill (`.claude/skills/clearly-document-the-environment-and-use-complete-sente/SKILL.md`) and ran the same bug-fix-and-report task twice with Claude Code 2.1.331 (Sonnet, project-only settings; no user/local skills): once without any skill, once with the forged skill.

- **Without skill:** searched the repo/docs, found no team practice, fixed the bug with 6/6 tests passing (4 fail before), and wrote a report whose format it said "is a guess" — with OS/Node/vitest but no Browser field.
- **With forged skill:** Claude Code explicitly called `Skill({"skill":"clearly-document-the-environment-and-use-complete-sente"})`, fixed the bug with 6/6 tests passing (4 fail before), and wrote `BUG_REPORT.md` with the forged guidance's exact environment fields — `OS: darwin (Darwin 27.2.0)`, `Browser: Not applicable (server-side)`, `Node.js: v26.13.0`, `vitest: 4.1.10` — in complete sentences.
- **Honest boundary:** both runs fixed the bug and wrote useful reports. The measured difference is which practice the agent loaded and applied, not automatic causal impact; the local transcripts are captured from Claude Code's stream-json output. Proof card: `16-external-agent-proof.png` in the gallery; method and excerpts are in `docs/external-agent-proof.md` in the repository.

## Hardened Rovo issue anchoring (v3.4.0)

The Rovo actions now treat the invoking Jira issue as authoritative. The agent prompt tells the agent to omit `issueKey` when invoked from an issue, never pick an issue from a list, and verify the returned issue key; the bundled skill documents the same rule. In code, an explicit `issueKey` that conflicts with the invoking issue fails closed with `Issue mismatch` instead of writing to a different issue. Focused action-arg tests are 13/13 and the full suite is 298 tests / 39 files; deployed to production and development as v3.4.0 with `forge lint` clean.

## Panel polish + canonical portable preview (v3.5–v3.6)

The Codegeist panel got a finishing pass after the v3.4.0 anchor work. It now leads with the portable `SKILL.md` artifact on a warm card, uses one header status and a three-step tracker (`Forge` → `Review & publish` → `Receipt`), and returns canonical `portableMarkdown` built by `skillMarkdown()` so preview and Copy match the published Confluence artifact. Copy has a manual fallback when clipboard access is blocked; Re-forge and Update receipt open prefilled forms; the receipt is a structured card with evidence, proof, and the operator-recorded boundary. Added `panel-view.ts` + tests and `panelPayload` tests; Forge typecheck and `forge lint` clean; deployed v3.6.0 to production and development. Screenshots: `17-portable-skill-preview.png`, `18-prefilled-receipt-edit.png`.

## Panel workflow + Rovo alignment (v3.7.0)

The panel now uses one step rail (`Forge` → `Review & publish` → `Receipt`) with the redundant header status chip and duplicate heading removed, inline Confluence URL / `owner/name` validation, a recent Confluence pages picker, and an **Apply in your agent** card after publishing with the install path and a copyable starter prompt tied to the issue. The receipt shows descriptive evidence labels (e.g. `Pull request udirobert/fondof#1`) and tighter operator-recorded wording. The Rovo/MCP actions now return artifact-first summaries, a bounded `preview` of the portable `SKILL.md` instead of dumping raw markdown, `issueUrl`, publish target, and handoff details. Full suite **318 tests / 40 files**; Forge typecheck and `forge lint` clean; deployed v3.7.0 to production and development and verified live on CLSD-9 (step rail, handoff card/prompt, PR evidence label, copy-prompt fallback).

## Confidence pass (v3.8–v3.9)

The final live pass tightened two rough edges found during judge rehearsal. The long **Apply in your agent** starter prompt now wraps in a monospace code block instead of clipping, and the Recent Confluence pages picker now maps pages using the Confluence list response's root `_links.base` with a canonical `/pages/<id>` fallback (fixing pages whose link pointed at a space overview). Rovo/MCP response construction and recent-page mapping moved into `action-results.ts` with 10 contract tests. Full suite **328 tests / 41 files**; Forge typecheck and `forge lint` clean; deployed v3.9.0 to production and development. Live checks on the clean judge site: fresh issue KAN-3 (inline URL/repo validation, forge, publish to SD page 1114114, handoff card, invalid `http://` evidence blocked inline, valid PR evidence label, receipt recorded) and KAN-4 (recent picker fills and forges; an unreadable page reports the 404 read error). On the demo site, fresh issue CLSD-10 ran the updated `fondof skill builder` Rovo agent through forge → publish → record-outcome: artifact-first summary with collapsible preview, publish details with install path and starter prompt, and a labeled operator-recorded receipt comment; publish created [ENGS page 5046274](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/5046274/Skill+Bug+Reporting+in+fondof). The conflicting-`issueKey` `Issue mismatch` guard remains covered by `actions-args.test.ts`.

## Live Forge run history (verified 21 Dec 2026)

The Codegeist loop is live on a real Atlassian site, not a mock. On Jira issue CLSD-6 ("Test fondof forge loop"), with the fondof Forge app installed (`ari:cloud:ecosystem::app/ec8e7120-b470-4d9a-9661-f2bcda23ec4c`, current production v3.9.0, `forge lint` clean):

1. In the **Jira issue panel**, we pasted Confluence page *Logistics Bug Reporting Process* (ENGS space) and target repo `udirobert/fondof`, then clicked **Forge skill**.
2. The app read the page with its own Confluence permissions, called the production Worker over **Forge Remote** (FIT/JWKS verified), and returned the fitted skill `013df6c2040b` (*Clear Bug Reporting with fondof*).
3. **Publish to Confluence + link issue** created [Skill — Clear Bug Reporting with fondof](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4194306/Skill+Clear+Bug+Reporting+with+fondof) in the ENGS skill library and commented the link on CLSD-6.
4. **Record outcome** posted the outcome comment on the issue and stored it against the artifact.

Two more live runs on the same issue confirmed that different sources produce materially different fitted skills:

- *Dashloop Synchronization Architecture* (ENGS 2523162) → skill `67da15b7f469` (*Real-Time Synchronization with WebSockets and CRDTs*) → [ENGS page 4227074](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4227074/Skill+Real-Time+Synchronization+with+WebSockets+and+CRDTs) → linked on CLSD-6 → outcome recorded.
- *e-Trace Bug Reporting Process* (ENGS 2523156), captured live on 21 Dec 2026 and shown in the narrated judge film → skill `0858a6c59e19` (*Reproducible Bug Reporting for Fondof*) → [ENGS page 4259842](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4259842/Skill+Reproducible+Bug+Reporting+for+Fondof) → linked on CLSD-6 → outcome recorded.

**Three different Confluence pages produced three different repo-fitted skills.** Screenshots and the demo film are in `docs/codegeist-assets/`; the verification ledger is in `docs/codegeist-2026.md`.

## What makes fondof different

Codegeist 2026 has many strong Rovo Q&A assistants, context summaries, triage panels and decision-drift checkers. Most of them answer a question in chat or flag a conflict. **fondof produces a durable artifact and closes the loop around it:**

- **Not chat output — a shipped skill.** The result is a reviewable, copyable `SKILL.md` fitted to a named repository, with provenance back to the source page and Jira issue. It can be copied into any agent that reads the Agent Skills format.
- **Context is transformed, not just retrieved.** fondof reads a team's documented practice, extracts the reusable ideas, and adapts them to the repository's stack and conventions rather than returning a generic summary.
- **The artifact lives where the team works.** Publish writes an adoption-ready page into the Confluence skill library and comments the link on the Jira issue. The outcome is recorded on the issue as an operator-recorded receipt with optional https evidence link and proof line, stored against the artifact; fondof still does not claim automated causal impact measurement.
- **One implementation across three agent surfaces.** The Jira panel, the three Rovo actions, and the `rovo:mcp` tools all share the same implementation in `src/lib/flow.ts`; the bundled Rovo skill and agent are bound to those actions, so the agent surface cannot drift from the panel.
- **Current issue anchoring.** Rovo passes deterministic Jira context; an explicit `issueKey` that conflicts with it is rejected with "Issue mismatch" instead of writing to the wrong issue. The bundled agent and skill instruct the model to omit `issueKey` when invoked from an issue, never pick an issue from a list, and ask for the issue when none is in context.
- **Evidence over assertion.** Three live runs on the demo site, a clean-site install and full loop on a fresh Atlassian site, a live Rovo agent completing forge → publish → outcome, a worked application on CLSD-9 → merged PR #1 with a red→green test, an external Claude Code run that explicitly loaded the forged `SKILL.md`, a FIT/JWKS-verified Forge Remote call to a production Worker, and 328 passing tests (41 files).

## Inspiration

Teams already write down how they work — runbooks, postmortems, architecture decisions, coding standards, incident lessons — and they live in Confluence. Work lives in Jira; code lives in Bitbucket. But when an agent starts working on an issue, none of that knowledge reliably reaches it. Copying a page into a prompt is manual, lossy, and impossible to govern. The knowledge exists; the operational handoff to agents is missing.

fondof closes that loop: it turns Atlassian-held knowledge into a **repository-fitted agent skill**, attached to the real work item, with the outcome recorded back on the issue.

## What it does (the Codegeist loop)

1. A **Confluence page** holds a team practice (incident lesson, runbook, standard).
2. A **Jira issue** describes the work and the target repository.
3. The fondof **Forge app** (Jira issue panel, or a Rovo action / MCP tool) reads the page and issue context.
4. The app calls the fondof service over **Forge Remote** (FIT-verified with Atlassian's JWKS) — `POST /api/atlassian/compose` extracts the reusable ideas and fits them to the target repo's stack, conventions, and paths.
5. The app writes the result back into Atlassian: a **Confluence skill-library page** with the copyable `SKILL.md`, and a **Jira issue comment** linking source page → skill → repo → work item.
6. On the agent side, the same flow is exposed as **three reusable Rovo actions** (`forge-skill`, `publish-skill`, `record-outcome`) also served as **MCP tools via `rovo:mcp`**, with a bundled `rovo:skill` and `rovo:agent`. The web app (`fondof.netlify.app`) additionally exposes `search_skills` / `get_skill` / `compose_skill` as WebMCP tools with a live `/.well-known/webmcp` manifest.

## Why this fits Codegeist

This is the "build with context, ship with confidence" loop: **Confluence supplies knowledge, Jira supplies work, Rovo/MCP supplies the agent surface**, and the Forge app ties them together with linked artifacts (source page, work item, generated skill, outcome all connected on the issue). The output is not a generic prompt — it is fitted to a real repository, published into the team's knowledge base, attached to real work, and followed by an outcome.

## How we built it

- **Forge app** (`packages/atlassian-forge`, app id `ec8e7120-b470-4d9a-9661-f2bcda23ec4c`, nodejs22.x): Jira issue panel + `action` modules + `rovo:mcp` + bundled `rovo:skill`/`rovo:agent`, deployed to production and development (**v3.9.0**, `forge lint` clean; `app.rovo` committed with tag `fondof`). Remote declared with `operations: [compute, storage]`, `inScopeEUD: false` for PINNED data residency; the remote route verifies the Forge Invocation Token against Atlassian's JWKS and checks `FONDOF_FORGE_APP_ID`. v3.4.0 anchors Rovo actions to the invoking Jira issue: conflicting explicit `issueKey` values fail with `Issue mismatch`, and the agent prompt/bundled skill tell the agent to omit `issueKey` on an issue, never pick issues from lists, and verify returned keys. v3.5–3.6 add the portable-skill panel pass: canonical preview/copy, prefilled edits, structured receipt card, and panel-view tests; v3.7.0 adds single-rail progress, inline validation with a recent-page picker, post-publish agent handoff with starter prompt, descriptive evidence labels, and aligned Rovo/MCP responses; v3.8–3.9 wrap the starter prompt, fix the recent-page picker base mapping, and add action-result contract tests.
- **Confluence writeback** uses the v2 REST API: the app resolves an optional `SKILL_SPACE_KEY` to a numeric space id (`read:space:confluence`); if the key is unset or missing on a fresh site it falls back to the source page's space, then the first usable site space. It creates the skill page with `POST /wiki/api/v2/pages` (`write:page:confluence`), retries at the space root if an optional parent page id is invalid, then comments the page link on the Jira issue with ADF.
- **fondof service:** Cloudflare Worker + Hono (`fondof-api.trustfall.workers.dev`, v6d87d6be, `status: ok`) with Durable Objects, KV, Workers AI for LLM + embeddings; Firecrawl/Readability + YouTube transcripts for ingestion; Exa for semantic search of the public skill pool. Verified Forge Remote requests are rate-limited per installation, not shared client IP.
- **Web app:** Next.js 16 + Tailwind + Framer Motion on Netlify (`fondof.netlify.app`), with the WebMCP provider registering the three agent tools and the `/.well-known/webmcp` manifest + `Permissions-Policy` for discovery.
- **Evidence-backed outcome receipts and panel:** the Jira panel is a guided Forge → Review & publish → Receipt flow with a three-step tracker, collapsed source after forge (prefilled on Re-forge), canonical `SKILL.md` preview/copy before publish, one primary next action, and a structured receipt card with a prefilled edit form. Panel and `record-outcome` accept optional `evidenceUrl` (https) and `proof`; Jira comments label them as an operator-recorded receipt, not automatically verified impact.
- **Provenance:** optional SkillPool on Monad testnet (contestable quality scores); MIT-licensed monorepo (pnpm workspaces: web, api, core, cli, contracts, shared, atlassian-forge), **328 passing tests** (41 files).

## Try it / verify

- **Forge app install link:** provided in the submission form (Distribution: "Sharing with anyone"; installs into Jira and Confluence). Source: https://github.com/udirobert/fondof (`packages/atlassian-forge`).
- **Live web app** (10 free forges/month, no sign-in): https://fondof.netlify.app
- **API:** https://fondof-api.trustfall.workers.dev
- **WebMCP manifest (live):** https://fondof.netlify.app/.well-known/webmcp
- **Example public skill fitted to this repo:** https://fondof.netlify.app/s/0xf6b9ad56832dbf200f5444bad4ecb43bcaee7b19f6aa26b9e5eab81922515657

### Judge test path (about 2 minutes)

1. Install the app from the submission's installation link (Jira + Confluence; no credentials or personal data required) and open any Jira issue. On a fresh issue, click **View app actions** / **Add app** → **fondof** once to add the panel, then open it.
2. Paste a Confluence page URL that holds a team practice (a runbook, incident lesson, bug-reporting or testing standard) and a target repository in `owner/name` form, then click **Forge skill**. Expected: invalid URLs or repo names show an inline message before the button enables, and recent Confluence pages are offered as one-click fills. A fitted `SKILL.md` appears with its title, `Fitted to <repo>`, a skill hash, and the source title. The canonical markdown preview is open for review/copy before publishing, and **Re-forge skill** prefills the source fields.
3. Click **Publish to Confluence + link issue**. Expected: a `Skill — <title>` page is created in the source page's space (or the configured skill library) and a link comment is posted on the Jira issue. An **Apply in your agent** card shows the install path and a copyable starter prompt tied to the issue (with a manual fallback if clipboard access is blocked). Then enter what changed, optionally an https PR/commit/CI evidence link and a one-line proof/check — evidence links get a descriptive label such as `Pull request owner/repo#1` and invalid links are flagged before saving — and click **Record receipt**; the structured receipt comment appears on the issue and is stored against the artifact.
4. **Bonus evidence (Best Agents):** the manifest `app.rovo` block (tag `fondof`) declares `rovo:agent` *fondof skill builder*, `rovo:skill` *fondof-confluence-skill* depending on the three reusable `action` modules (`forge-skill`, `publish-skill`, `record-outcome`), and `rovo:mcp` *fondof skills* exposing those three tools to Rovo Studio agents and (once a site admin enables external exposure) MCP clients.
5. **Honest limits:** Forge function calls have a 25-second timeout; a slow first Forge attempt can return a timeout message and a retry usually completes in about 5 seconds. Runtime-forged skills are Confluence pages and MCP tools, not dynamically registered bundled Rovo skills. Outcome receipts are operator-recorded with optional linked evidence and proof, not automatically verified causal impact. Worked example CLSD-9 → PR #1 proves the evidence path with a merged red→green test, but it is one manual worked example, not automated impact measurement.

### Live evidence and demo

- **Atlassian run evidence (21 Dec 2026):** Jira issue `CLSD-6` on `one-atlas-z5t5j.atlassian.net` — three live runs: ENGS `2523148` → skill `013df6c2040b` → ENGS page `4194306`; ENGS `2523162` → skill `67da15b7f469` → ENGS page `4227074`; ENGS `2523156` → skill `0858a6c59e19` → ENGS page `4259842`. Screenshots are in the gallery and `docs/codegeist-assets/`; ledger in `docs/codegeist-2026.md`.
- **Clean-site and live Rovo evidence (21 Dec 2026):** fresh Jira + Confluence site `papasworkspace-25857694.atlassian.net` completed Forge → Publish (SD page `950274`) → Record outcome on KAN-2 in 6.0s / 2.4s / 1.2s. On the demo site, the installed Rovo agent *fondof skill builder* forged *Bug Reporting for Fondof* on fresh issue CLSD-8, then published ENGS page `4784130`, linked CLSD-8, and recorded the outcome live. Screenshots: `12-clean-site-verified.png`, `13-rovo-live-agent.png`, `14-rovo-live-publish-outcome.png`.
- **Worked application (21 Dec 2026):** CLSD-9 — ENGS `2523148` → skill `c9133ff288cb` → ENGS page `4325380` → receipt on CLSD-9 with [PR #1](https://github.com/udirobert/fondof/pull/1), merged `befca39`, and red→green test proof (`RangeError: Invalid code point 99999999` before, passes after). Screenshot: `15-worked-pr-receipt.png`.
- **Final confidence pass (22 Dec 2026):** clean-site fresh issues KAN-3/KAN-4 verified inline validation, recent-page picker, unreadable-page 404 feedback, invalid evidence blocking, publish to SD page `1114114`, handoff card, and receipt. Demo-site fresh issue CLSD-10 verified the updated Rovo agent loop (skill `e50d67d4dc18` → [ENGS page 5046274](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/5046274/Skill+Bug+Reporting+in+fondof) *Bug Reporting in fondof* → labeled receipt comment). Screenshots refreshed at v3.9.0: `15-worked-pr-receipt.png`, `17-portable-skill-preview.png`, `18-prefilled-receipt-edit.png`.
- **Demo video (2:29 combined public film):** https://youtu.be/sTz__BzpdgM — the original 95s narrated film (paste the e-Trace page and repo → Forge skill → *Reproducible Bug Reporting for Fondof* `0858a6c59e19` → publish ENGS page `4259842` and link CLSD-6 → record outcome; three-run proof; Rovo/Forge surfaces), followed by the v3.3 update: guided panel + evidence receipt, worked CLSD-9 → PR #1 with red→green proof, and the external-agent proof. Original 95s cut: https://youtu.be/Nfxx7p2YvE4.

## Challenges we ran into

- **Trust between Forge and the Worker:** the remote route verifies FIT tokens via Atlassian's JWKS rather than a shared secret; without `FONDOF_FORGE_APP_ID` it rejects everything.
- **Blank Jira panel:** the UI Kit panel mounted nothing until we added the missing `ForgeReconciler.render(<App />)` call and pinned React 18.3.1 to match `@forge/react`'s reconciler (a React 19 copy in the bundle crashed the render).
- **Confluence v1 create is gone for apps:** `POST /wiki/rest/api/content` returned HTTP 410 Gone; migrated publishing to `POST /wiki/api/v2/pages` with space-id lookup, added `write:page:confluence` + `read:space:confluence`, and upgraded both Jira and Confluence installations.
- **Data residency:** keeping the app PINNED-eligible required declaring remote `operations: [compute, storage]` and keeping generated skills private to the tenant.
- **Honest Rovo claims:** a generated skill cannot become a bundled `rovo:skill` at runtime — the app ships a static action/agent surface, and runtime artifacts are Confluence pages/MCP tools.
- **Outcome verification is manual:** `record-outcome` posts an operator-recorded receipt; it now carries optional https evidence and proof (worked example CLSD-9 → merged PR #1), but it still does not automatically prove that a repo diff or behavior change was caused by the skill.
- **Multi-source composition** across up to four sources with dedup, merging, and structured `source_failures` instead of silent swallows.

## Accomplishments that we're proud of

- A live Forge app — Jira issue panel plus a Rovo agent, bundled skill, three reusable actions and MCP tools — verified end-to-end on a real site: Confluence source → repo-fitted skill → published Confluence skill page → linked Jira issue → recorded outcome. Three live runs from three different source pages produced three distinct fitted skills, and the installed Rovo agent completed the full forge → publish → outcome loop on CLSD-8.
- A worked application on CLSD-9 → merged PR #1 with a real red→green regression test and a structured evidence receipt in Jira.
- FIT/JWKS-verified Forge Remote call into a production Cloudflare Worker.
- A live WebMCP implementation (three tools, manifest, permissions policy) so any agentic browser can use the same capabilities with zero setup.
- Open source (MIT), 328 passing tests (41 files), public skill pool with shareable `/s/{hash}` pages.

## What's next

- Teamwork Graph ingestion so source page → skill → issue → outcome becomes queryable organizational memory.
- Marketplace listing of the Forge app.
- Automated outcome verification across PRs and repo deltas tied to SkillPool scores (manual linked evidence is now supported; CLSD-9 → PR #1 is the worked example).
