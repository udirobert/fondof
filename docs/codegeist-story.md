**fondof turns team practices written in Confluence into a repo-fitted agent skill — then closes the loop in Jira and Confluence.**

Paste a Confluence page and a target repository into the Jira issue panel. fondof forges a copyable `SKILL.md` fitted to that repository's stack and conventions, publishes an adoption-ready skill page into the Confluence skill library, links it on the Jira issue, and records an operator-reported outcome receipt. The same flow is available to Rovo agents and MCP clients through three reusable actions.

## Live Forge result (verified 21 Dec 2026)

The Codegeist loop is live on a real Atlassian site, not a mock. On Jira issue CLSD-6 ("Test fondof forge loop"), with the fondof Forge app installed (`ari:cloud:ecosystem::app/ec8e7120-b470-4d9a-9661-f2bcda23ec4c`, production v3.3.0, `forge lint` clean):

1. In the **Jira issue panel**, we pasted Confluence page *Logistics Bug Reporting Process* (ENGS space) and target repo `udirobert/fondof`, then clicked **Forge skill**.
2. The app read the page with its own Confluence permissions, called the production Worker over **Forge Remote** (FIT/JWKS verified), and returned the fitted skill `013df6c2040b` (*Clear Bug Reporting with fondof*).
3. **Publish to Confluence + link issue** created [Skill — Clear Bug Reporting with fondof](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4194306/Skill+Clear+Bug+Reporting+with+fondof) in the ENGS skill library and commented the link on CLSD-6.
4. **Record outcome** posted the outcome comment on the issue and stored it against the artifact.

Two more live runs on the same issue confirmed that different sources produce materially different fitted skills:

- *Dashloop Synchronization Architecture* (ENGS 2523162) → skill `67da15b7f469` (*Real-Time Synchronization with WebSockets and CRDTs*) → [ENGS page 4227074](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4227074/Skill+Real-Time+Synchronization+with+WebSockets+and+CRDTs) → linked on CLSD-6 → outcome recorded.
- *e-Trace Bug Reporting Process* (ENGS 2523156), captured live on 21 Dec 2026 and shown in the narrated judge film → skill `0858a6c59e19` (*Reproducible Bug Reporting for Fondof*) → [ENGS page 4259842](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4259842/Skill+Reproducible+Bug+Reporting+for+Fondof) → linked on CLSD-6 → outcome recorded.

**Three different Confluence pages produced three different repo-fitted skills.** Screenshots and the demo film are in `docs/codegeist-assets/`; the verification ledger is in `docs/codegeist-2026.md`.

### Worked application: skill → PR → red→green test (CLSD-9)

On fresh issue CLSD-9, the panel forged *Clearly Document the Environment and Use Complete Sentences for Bug Reporting* (`c9133ff288cb`) from ENGS 2523148 and published [ENGS page 4325380](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4325380/Skill+Clearly+Document+the+Environment+and+Use+Complete+Sentences+for+Bug+Reporting). The outcome receipt links [PR #1](https://github.com/udirobert/fondof/pull/1) (merged `befca39`) with proof that the focused regression test failed before (`RangeError: Invalid code point 99999999`) and passed after; the PR branch suite was 290/38, and the repo suite is 296/39 after the panel/receipt tests. The real fix keeps malformed out-of-range and surrogate numeric entities from crashing Confluence page reads. Screenshot: `15-worked-pr-receipt.png`.

## What makes fondof different

Codegeist 2026 has many strong Rovo Q&A assistants, context summaries, triage panels and decision-drift checkers. Most of them answer a question in chat or flag a conflict. **fondof produces a durable artifact and closes the loop around it:**

- **Not chat output — a shipped skill.** The result is a reviewable, copyable `SKILL.md` fitted to a named repository, with provenance back to the source page and Jira issue. It can be copied into any agent that reads the Agent Skills format.
- **Context is transformed, not just retrieved.** fondof reads a team's documented practice, extracts the reusable ideas, and adapts them to the repository's stack and conventions rather than returning a generic summary.
- **The artifact lives where the team works.** Publish writes an adoption-ready page into the Confluence skill library and comments the link on the Jira issue. The outcome is recorded on the issue as an operator-recorded receipt with optional https evidence link and proof line, stored against the artifact; fondof still does not claim automated causal impact measurement.
- **One implementation across three agent surfaces.** The Jira panel, the three Rovo actions, and the `rovo:mcp` tools all share the same implementation in `src/lib/flow.ts`; the bundled Rovo skill and agent are bound to those actions, so the agent surface cannot drift from the panel.
- **Evidence over assertion.** Three live runs on the demo site, a clean-site install and full loop on a fresh Atlassian site, a live Rovo agent completing forge → publish → outcome, a worked application on CLSD-9 → merged PR #1 with a red→green test, a FIT/JWKS-verified Forge Remote call to a production Worker, and 296 passing tests.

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

- **Forge app** (`packages/atlassian-forge`, app id `ec8e7120-b470-4d9a-9661-f2bcda23ec4c`, nodejs22.x): Jira issue panel + `action` modules + `rovo:mcp` + bundled `rovo:skill`/`rovo:agent`, deployed to production and development (**v3.3.0**, `forge lint` clean; `app.rovo` committed with tag `fondof`). Remote declared with `operations: [compute, storage]`, `inScopeEUD: false` for PINNED data residency; the remote route verifies the Forge Invocation Token against Atlassian's JWKS and checks `FONDOF_FORGE_APP_ID`.
- **Confluence writeback** uses the v2 REST API: the app resolves an optional `SKILL_SPACE_KEY` to a numeric space id (`read:space:confluence`); if the key is unset or missing on a fresh site it falls back to the source page's space, then the first usable site space. It creates the skill page with `POST /wiki/api/v2/pages` (`write:page:confluence`), retries at the space root if an optional parent page id is invalid, then comments the page link on the Jira issue with ADF.
- **fondof service:** Cloudflare Worker + Hono (`fondof-api.trustfall.workers.dev`, v6d87d6be, `status: ok`) with Durable Objects, KV, Workers AI for LLM + embeddings; Firecrawl/Readability + YouTube transcripts for ingestion; Exa for semantic search of the public skill pool. Verified Forge Remote requests are rate-limited per installation, not shared client IP.
- **Web app:** Next.js 16 + Tailwind + Framer Motion on Netlify (`fondof.netlify.app`), with the WebMCP provider registering the three agent tools and the `/.well-known/webmcp` manifest + `Permissions-Policy` for discovery.
- **Evidence-backed outcome receipts and panel:** the Jira panel is a guided Forge → Publish → Outcome flow with progress state, collapsed source after forge, one primary next action, and a receipt card. Panel and `record-outcome` accept optional `evidenceUrl` (https) and `proof`; Jira comments label them as an operator-recorded receipt, not automatically verified impact.
- **Provenance:** optional SkillPool on Monad testnet (contestable quality scores); MIT-licensed monorepo (pnpm workspaces: web, api, core, cli, contracts, shared, atlassian-forge), **296 passing tests** (39 files).

## Try it / verify

- **Forge app install link:** provided in the submission form (Distribution: "Sharing with anyone"; installs into Jira and Confluence). Source: https://github.com/udirobert/fondof (`packages/atlassian-forge`).
- **Live web app** (10 free forges/month, no sign-in): https://fondof.netlify.app
- **API:** https://fondof-api.trustfall.workers.dev
- **WebMCP manifest (live):** https://fondof.netlify.app/.well-known/webmcp
- **Example public skill fitted to this repo:** https://fondof.netlify.app/s/0xf6b9ad56832dbf200f5444bad4ecb43bcaee7b19f6aa26b9e5eab81922515657

### Judge test path (about 2 minutes)

1. Install the app from the submission's installation link (Jira + Confluence; no credentials or personal data required) and open any Jira issue. On a fresh issue, click **View app actions** / **Add app** → **fondof** once to add the panel, then open it.
2. Paste a Confluence page URL that holds a team practice (a runbook, incident lesson, bug-reporting or testing standard) and a target repository in `owner/name` form, then click **Forge skill**. Expected: a fitted `SKILL.md` appears with its title, `Fitted to <repo>`, a skill hash, and the source title.
3. Click **Publish to Confluence + link issue**. Expected: a `Skill — <title>` page is created in the source page's space (or the configured skill library) and a link comment is posted on the Jira issue. Then enter what changed, optionally an https PR/commit/CI evidence link and a one-line proof/check, and click **Record outcome**; the structured receipt comment appears on the issue and is stored against the artifact.
4. **Bonus evidence (Best Agents):** the manifest `app.rovo` block (tag `fondof`) declares `rovo:agent` *fondof skill builder*, `rovo:skill` *fondof-confluence-skill* depending on the three reusable `action` modules (`forge-skill`, `publish-skill`, `record-outcome`), and `rovo:mcp` *fondof skills* exposing those three tools to Rovo Studio agents and (once a site admin enables external exposure) MCP clients.
5. **Honest limits:** Forge function calls have a 25-second timeout; a slow first Forge attempt can return a timeout message and a retry usually completes in about 5 seconds. Runtime-forged skills are Confluence pages and MCP tools, not dynamically registered bundled Rovo skills. Outcome receipts are operator-recorded with optional linked evidence and proof, not automatically verified causal impact. Worked example CLSD-9 → PR #1 proves the evidence path with a merged red→green test, but it is one manual worked example, not automated impact measurement.

### Live evidence and demo

- **Atlassian run evidence (21 Dec 2026):** Jira issue `CLSD-6` on `one-atlas-z5t5j.atlassian.net` — three live runs: ENGS `2523148` → skill `013df6c2040b` → ENGS page `4194306`; ENGS `2523162` → skill `67da15b7f469` → ENGS page `4227074`; ENGS `2523156` → skill `0858a6c59e19` → ENGS page `4259842`. Screenshots are in the gallery and `docs/codegeist-assets/`; ledger in `docs/codegeist-2026.md`.
- **Clean-site and live Rovo evidence (21 Dec 2026):** fresh Jira + Confluence site `papasworkspace-25857694.atlassian.net` completed Forge → Publish (SD page `950274`) → Record outcome on KAN-2 in 6.0s / 2.4s / 1.2s. On the demo site, the installed Rovo agent *fondof skill builder* forged *Bug Reporting for Fondof* on fresh issue CLSD-8, then published ENGS page `4784130`, linked CLSD-8, and recorded the outcome live. Screenshots: `12-clean-site-verified.png`, `13-rovo-live-agent.png`, `14-rovo-live-publish-outcome.png`.
- **Worked application (21 Dec 2026):** CLSD-9 — ENGS `2523148` → skill `c9133ff288cb` → ENGS page `4325380` → receipt on CLSD-9 with [PR #1](https://github.com/udirobert/fondof/pull/1), merged `befca39`, and red→green test proof (`RangeError: Invalid code point 99999999` before, passes after). Screenshot: `15-worked-pr-receipt.png`.
- **Demo video (95s, public, narrated judge film):** https://youtu.be/Nfxx7p2YvE4 — built from real captures of the live Jira/Confluence run on 21 Dec 2026: paste the e-Trace page and repo → Forge skill → *Reproducible Bug Reporting for Fondof* (`0858a6c59e19`) → publish ENGS page `4259842` and link CLSD-6 → record outcome; then the published Confluence skill page, the three-run proof, and the Rovo/Forge surfaces.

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
- Open source (MIT), 296 passing tests (39 files), public skill pool with shareable `/s/{hash}` pages.

## What's next

- Teamwork Graph ingestion so source page → skill → issue → outcome becomes queryable organizational memory.
- Marketplace listing of the Forge app.
- Automated outcome verification across PRs and repo deltas tied to SkillPool scores (manual linked evidence is now supported; CLSD-9 → PR #1 is the worked example).
