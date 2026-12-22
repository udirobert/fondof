# fondof — Codegeist 2026 run sheet

> - **Status:** **submitted** to Codegeist 2026; Forge app deployed to **production and development (v3.9.0, `forge lint` clean)** as `ari:cloud:ecosystem::app/ec8e7120-b470-4d9a-9661-f2bcda23ec4c`, installed in Jira + Confluence on `one-atlas-z5t5j.atlassian.net` and the clean judge site `papasworkspace-25857694.atlassian.net`, Distribution "Sharing with anyone". Full loop verified live on 2026-12-21–22: demo-site runs forge → publish to ENGS → issue comments → outcome recorded; fresh-site KAN-2 forge → publish to SD 950274 → outcome receipt; live Rovo agent completing forge → publish (ENGS 4784130) → outcome on CLSD-8; evidence-backed receipt on CLSD-9 → merged PR #1 with red→green test proof; v3.7.0 panel workflow verified live with single-rail progress, Apply in your agent handoff/starter prompt with manual copy fallback, and descriptive evidence labels; v3.8–v3.9 wrap the starter prompt, fix the recent-page picker base mapping, add action-result contract tests, and re-verify live on clean-site KAN-3/KAN-4 and demo-site Rovo CLSD-10; 328 tests / 41 files (screenshots including `15-worked-pr-receipt.png`, `16-external-agent-proof.png`, `17-portable-skill-preview.png`, and `18-prefilled-receipt-edit.png` in [`codegeist-assets/`](codegeist-assets/); combined 2:29 film: https://youtu.be/sTz__BzpdgM, original 95s cut: https://youtu.be/Nfxx7p2YvE4; external-agent proof: [`external-agent-proof.md`](external-agent-proof.md)). Worker route `POST /api/atlassian/compose` is live (version 6d87d6be, `status: ok`; per-installation rate limit). Setup and known limits: [`forge-app.md`](forge-app.md).
> - **Deadline:** Tuesday, December 22, 2026 at 12:00pm PST — entry submitted early and editable in place until the deadline.
> - **Rules verified:** 2026-12-14 against [the official rules](https://codegeist2026.devpost.com/rules) and the [hackathon overview](https://codegeist2026.devpost.com/). Prize/tier structure and required submission fields were corrected from that pass; see the decision log.
> - **Sibling candidate:** [`ostryn`](../../ostryn/docs/codegeist-2026.md). Build both in parallel, then submit the stronger one.

This is the working run sheet for adapting fondof into a Codegeist submission. It should stay factual: what is being built, what is cut, what proves the thesis, and when the dual-track decision is made.

## 1. Submission thesis

**Category:** Apps for Software Teams — one of three official categories (the others are Apps for Business Teams and Apps for Specialized Industries). Grand prizes are awarded **per category**: 1st/2nd/3rd each have 3 winners, one per category. Choosing Software Teams means the contest is confined to that field, not the whole pool.

**One-line pitch:** fondof turns the knowledge already scattered across Confluence, Jira, and Bitbucket into repository-aware agent skills and measurable agent behavior.

**User:** an engineering lead, developer-experience/platform engineer, or technical program owner who wants agents to use the team's own practices rather than generic instructions.

**Problem:** teams write runbooks, postmortems, architecture decisions, coding standards, and incident lessons, but agents do not reliably use that knowledge when they work in the repository. Copying a document into a prompt is manual, lossy, and impossible to govern. The knowledge exists; the operational handoff is missing.

**Why this fits Codegeist:** this is the exact context-to-confidence loop. Confluence supplies knowledge, Jira supplies work, Bitbucket supplies code context, Teamwork Graph supplies relationships, and Rovo/MCP supplies the agent surface.

**Non-negotiable product boundary:** fondof is not a generic prompt generator. The output must be fitted to a repository, attached to real work, and evaluated by an outcome.

## 2. Eligibility and packaging constraints

Hard requirements for the submission:

- Build an app on **Atlassian Forge**.
- Integrate at least one Atlassian product or platform capability: Jira, Confluence, Jira Service Management, Bitbucket, Teamwork Graph, or Rovo.
- Because fondof existed before the submission period, it must be **updated or rebuilt on Forge after October 27, 2026** and include a Forge manifest plus at least one Forge module.
- Judges must install it through an installation link and run it in a clean environment.
- Include detailed configuration instructions for every integration.
- Include a public YouTube demo video under five minutes.
- The app must work as shown; no shallow wrapper or single hardcoded path.
- Required Devpost fields, beyond the video and install link: a text description of features and functionality, an explicit explanation of **how the project meets the main technology requirement**, and a selection of Category plus every Bonus Prize claimed, each with its own write-up. A claimed bonus without a write-up is a wasted claim.
- Participation Prize (swag) goes to the first 300 Eligible Submissions, first-come first-served, max 4 per submission. Submitting an eligible entry early is worth doing even while polish continues — a draft submission can be saved before the deadline but cannot be edited after it.

Official pages:

- [Hackathon overview](https://codegeist2026.devpost.com/)
- [Official rules](https://codegeist2026.devpost.com/rules)
- [Forge documentation](https://developer.atlassian.com/platform/forge/)
- [Forge Remote](https://developer.atlassian.com/platform/forge/remote/)
- [Forge app compatibility](https://developer.atlassian.com/platform/forge/app-compatibility/)
- [Rovo modules](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-index/)
- [Rovo MCP](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/)
- [Teamwork Graph connectors](https://developer.atlassian.com/platform/forge/build-a-teamwork-graph-connector/)

## 3. The demo slice to build

Build one end-to-end loop that visibly uses Atlassian context:

1. A Confluence page contains a team practice — for example, an incident-review lesson, deployment runbook, testing standard, or migration decision.
2. A Jira issue describes real work in a target Bitbucket repository.
3. The operator invokes fondof from the Atlassian surface with the page and repository as context.
4. Forge calls the deployed fondof service through Forge Remote.
5. The service extracts the useful ideas, fits them to the target repository's stack and conventions, and returns a concise `SKILL.md` plus structured metadata.
6. The Forge app writes the result back into Atlassian:
   - a skill artifact or generated page in a Confluence skill library;
   - a link/comment on the Jira issue;
   - machine-readable references connecting source page, target repository, work item, generated skill, and outcome.
7. The operator or agent applies the skill to the issue and records what happened.
8. A static bundled Rovo skill/agent can use the app's actions; generated artifacts are exposed to outside agents through MCP/copy/export.
9. If time allows, the generated skill and outcome are ingested into Teamwork Graph as connected organizational memory.

The demo should use a real, small engineering task. A good fixture task is specific enough that the difference between generic agent behavior and skill-guided behavior is visible: add a migration safeguard, write a rollback checklist into implementation, apply a testing standard, or follow a service-specific incident lesson.

## 4. Important truth about generated Rovo skills

Do not overclaim dynamic Rovo registration.

A `rovo:skill` is bundled into a Forge app at deploy time. A per-team skill generated after installation cannot silently become a new bundled `rovo:skill` inside the same installed app. The honest architecture is therefore:

- the Forge app ships a **static** `rovo:skill`, `rovo:agent`, and/or action set that knows how to invoke fondof's capabilities;
- generated `SKILL.md` artifacts are tenant-specific outputs that can be copied into third-party agents, exported through MCP-compatible surfaces, stored in Confluence, or used as context by an agent;
- a generated artifact can become a built-in Rovo skill only through a deliberate app redeployment/release process, not magically at runtime.

This distinction matters for both judging credibility and technical correctness.

Implementation constraints to design around:

- `rovo:skill` packages a skill directory at deploy time; optional dependencies refer to Forge `action` modules from the same app.
- `rovo:mcp` exposes selected action keys as tools; an app can have at most one `rovo:mcp` module.
- `app.rovo` metadata is required for `rovo:mcp` and `rovo:skill` apps from **2027-01-05**. The schema the current CLI pins (`@forge/cli` 16.1.0 → `@forge/manifest` 13.10.0) still rejects it as an additional property, so it is **staged as a commented block** in `manifest.yml`: uncommenting it today fails validation and blocks deploy. Re-enable it when the installed CLI accepts it, and confirm with `pnpm --filter @fondof/atlassian-forge lint:manifest`.

## 5. What already exists and what must be new

### Reuse — the technical moat

- `packages/api/src/routes/compose.ts` — one-shot ingest + compose path.
- `packages/api/src/routes/ingest.ts` and `forge.ts` — extraction and fitting pipeline.
- `packages/api/src/lib/repo-context.ts` — repository-context detection/fitting support.
- `packages/api/src/lib/ssrf.ts` — required guard for user-supplied URL fetching.
- `packages/api/src/lib/skill-registry.ts` and evidence/metadata modules — durable public/private skill records and outcome evidence.
- `packages/core/src/composition/` — composable skill rendering and conflict handling.
- Existing live API and web product — proof that extraction, fitting, publishing, and sharing already work.

### Do not lead with

- The public SkillPool/crypto layer. It is optional provenance, not the Atlassian product wedge.
- The Netlify web app as the judge experience. Judges must experience the new loop inside Atlassian.
- Generic skill search. The submission is organizational knowledge turned into agent capability, not a directory.

### New for Codegeist

- A Forge app, probably under `packages/atlassian-forge/` or `packages/forge/`, with:
  - `manifest.yml`;
  - an Atlassian UI surface;
  - Forge Remote configuration for the deployed fondof API;
  - Forge functions/actions that orchestrate extraction, repository context, generation, and writeback;
  - Rovo/MCP/static skill modules if selected.
- An Atlassian connector/adaptor layer that maps:
  - Confluence page → source document;
  - Bitbucket repository → target repo context;
  - Jira issue → work context/outcome;
  - generated skill → Confluence artifact/library item.
- Demo seed content and a sample repository/task.
- Outcome capture tied to the Jira work item.

## 6. Reference architecture

```text
Confluence source page ─┐
Jira work item ─────────┼── Atlassian context selection
Bitbucket target repo ──┘
          │
          ▼
Forge app
  ├─ Confluence macro or page action: generate skill from this knowledge
  ├─ optional Jira issue panel: attach/apply skill to this work
  ├─ static rovo:skill / rovo:agent
  ├─ action modules exposed through rovo:mcp
  └─ optional graph:connector for skill + outcome objects
          │
          │ Forge Remote, verified invocation
          ▼
Deployed fondof service
  ├─ ingest / extract
  ├─ compose / fit to repo context
  ├─ skill registry
  └─ outcome evidence
          │
          ▼
Atlassian writeback
  ├─ Confluence skill-library page or artifact
  ├─ Jira issue comment/link/status
  └─ outcome metadata
```

### Product compatibility and installation shape

Do not assume one Forge app can span native Jira/Confluence modules and native Bitbucket modules. Forge multi-app compatibility is currently limited to Jira and Confluence on a single site, and Jira/Confluence site scopes cannot be mixed with Bitbucket workspace scopes in the same manifest. Treat this as a hard packaging constraint, not an implementation detail to discover later.

Recommended submission topology:

1. Build one primary Forge app for Jira + Confluence + Rovo. Make Jira the required app because the work item/outcome is the operational anchor and graph-enabled apps currently need to be installed into Jira; connect Confluence as the optional app for source pages and skill-library writeback.
2. Use Bitbucket repository context through the remote fondof service and the Bitbucket REST API for the fixture repository, without Bitbucket modules/scopes in the primary manifest. The core still satisfies Codegeist through Jira, Confluence, and Rovo; Bitbucket is supporting context, not the install surface.
3. Consider a separate optional Bitbucket Forge app only if a native repo/PR surface becomes essential. The rules do not explicitly bless multiple installation links, so the core demo must not depend on it.

This is a scoping decision in fondof's favor: the strongest story is organizational knowledge → fitted skill → Jira work outcome. Native Bitbucket UI is optional polish.

Multi-product data access is not automatic. App-based Rovo agents and tools can use data only in Atlassian apps where the app is installed/connected, so Gate 0 must prove that the same deployment can read the selected Confluence source page and write the Jira outcome before any polished UI work begins.

**Why Forge Remote:** the extraction/fitting service already exists and uses upstream model/search infrastructure. Rebuilding it inside Forge functions would be a shallow rewrite and would consume the deadline. Forge should own Atlassian context, orchestration, permissions, and native writeback; the remote service should own skill composition.

## 7. Atlassian surface decisions

Choose the lightest surface that makes the workflow native. Do not build all of these.

### Primary candidate: Confluence generation surface

Best fit because the input is organizational knowledge. A macro/page action can carry the source page id and configured target repository. The generated artifact can then be written into a skill-library page tree.

### Secondary candidate: Jira issue panel

Best fit when the work item is the organizing object. The issue panel can show attached skills, generation status, and outcomes. It is useful for proving that generated skills affect real work, but it should not become a second full product UI.

### Agent-first surface: Rovo/MCP

The strongest Atlassian-native differentiator. Expose a small set of actions through MCP and give the bundled static Rovo skill/agent instructions for when to use them.

| Tool/action | Purpose |
|---|---|
| `composeRepoSkill` | Generate a repository-fitted skill from a Confluence page, supplied need, or source URL plus target repo. |
| `getRepoContext` | Return concise Bitbucket repository context used for fitting. |
| `publishSkillArtifact` | Write a generated skill into the Confluence skill library. |
| `attachSkillToIssue` | Link a skill artifact to a Jira work item. |
| `recordSkillOutcome` | Record whether the skill changed the result, with evidence. |

## 8. Teamwork Graph and bonus strategy

Bonus surfaces are secondary to a working core. Recommended priority:

1. **Best Agents / MCP** — most natural for fondof. Ship static Rovo/MCP actions early if possible.
2. **Teamwork Graph integration** — ingest generated skill artifacts and outcome receipts as `atlassian:document` objects, associated with source documents/work items/repositories where supported.
3. **Marketplace published app** — optional; attempt only after the install link, video, and Devpost draft are complete. Cheaper than it looks: the rules accept *published to the Marketplace **or** submitted for listing*, and the evidence is either the listing link or the Marketplace review ticket link. Submitting for review is a viable path for this bonus.

The "Best Agents" bonus counts a Forge app that includes `rovo:agent`, `rovo:agentConnector`, or reusable `rovo:skill`/`rovo:action` modules other agents can invoke as tools — so the static skill/action set described in §4 qualifies, and the dynamic-limitation honesty costs nothing with the judges.

The graph story should be precise: **source knowledge, generated skills, repositories, work items, people, and outcomes become connected organizational memory.** Do not ingest whole pages or unnecessary content if a compact artifact and link is enough.

Teamwork Graph connectors add installation friction: graph-enabled apps currently need to be installed into Jira, then an organization admin connects the connector through Atlassian Administration. Keep this as a bonus path and write the setup steps explicitly; do not make the core generation demo depend on it.

## 9. Judge-environment fixture design

The judge should not need private infrastructure or keys. Use the deployed fondof service as the default remote backend and make Atlassian-side setup deterministic.

Required fixture assets:

- three seeded Confluence pages:
  1. deployment/incident lesson;
  2. testing or review standard;
  3. architecture/migration decision;
- one public sample Bitbucket repository with a small, inspectable task;
- two Jira issues:
  1. hero task where the skill visibly helps;
  2. control task or negative case;
- a skill-library parent page;
- a setup script or numbered manual steps.

The fixture must prove non-hardcoded behavior:

- different source pages produce different skills;
- at least one generation should be shown live;
- the skill must refer to actual repository conventions/files;
- outcome capture must compare agent behavior or implementation evidence, not merely say “useful”.

If model/search dependencies are unavailable, degrade honestly with a clear banner and cached example marked as cached. Do not present cached output as live generation.

## 10. Parallel-build schedule

This schedule assumes work starts December 9 and both fondof and Ostryn are built simultaneously. Adjust hours, not the gate order.

| Date | fondof milestone | Decision purpose |
|---|---|---|
| **Dec 9–10** | Create Forge app skeleton; verify install link on developer site; prove Jira/Confluence compatibility; choose primary Atlassian surface; define remote contract. | Gate 0: prove both candidates can be installable Forge apps. |
| **Dec 11–12** | End-to-end vertical slice: select source/repo → remote compose → generated skill returned into Forge UI. | Gate 1: prove the core loop is real. |
| **Dec 13–14** | Add Confluence artifact writeback, Jira issue linking, seeded fixture content, and clean setup instructions. | Decision gate 1: compare against Ostryn using the rubric below. |
| **Dec 15–16** | Add one bonus surface, preferably Rovo/MCP actions or graph ingestion. Capture one real outcome. | Decide whether bonus work helps or endangers the core. |
| **Dec 17** | Feature freeze candidate. Complete official-criteria scorecard for both projects. | Select the primary submission unless both are clearly submission-ready. |
| **Dec 18–19** | Polish product copy, record demo video, test clean install twice. | Presentation and reliability become the work. |
| **Dec 20** | Complete Devpost draft, installation instructions, bonus writeups, public YouTube upload. | Full rehearsal as a judge. |
| **Dec 21** | Buffer for broken installation, permissions, video retakes, and submission text. | No new features. |
| **Dec 22 before 12:00pm PST** | Submit. | Leave margin for Devpost/YouTube failures. |

## 11. Dual-track selection rubric

Score fondof and Ostryn at each decision gate using the official judging criteria. Use evidence, not optimism.

| Criterion | Question to answer with evidence |
|---|---|
| Technological implementation | Does it install and run end-to-end in a clean Atlassian site? Is the generated skill visibly fitted to real repository context rather than generic text? |
| Design | Does the experience feel native to Confluence/Jira/Rovo rather than the Netlify app pasted into an iframe? |
| Potential impact | Does it solve a credible dev-team problem: organizational knowledge not reaching agent behavior? |
| Innovation/idea | Is it clearly different from prompt templates, documentation search, and generic Rovo usage? |
| Presentation | Can the source → fitted skill → agent use → outcome loop be understood in under three minutes? |

Add two tie-breakers:

1. **Install reliability** — the project with the cleaner judge install wins.
2. **Bonus credibility** — the project with a working bonus surface beats one with a merely written bonus claim.

Decision rules:

- If one candidate is at least one point ahead on three of five official criteria at the Dec 14 gate, make it the lead.
- If both pass the Dec 17 feature-freeze gate, choose the one with the cleaner clean-site installation and stronger video narrative.
- Do not submit both unless both are substantially different, complete, and installation-tested. A weak second entry costs time better spent making the stronger entry win.

## 12. Verification checklist

Before calling the app submission-ready:

- [ ] `forge deploy` and installation link work on a clean Atlassian developer site.
- [ ] Jira-required/Confluence-optional installation and connection steps are documented and tested.
- [ ] The primary manifest contains no Bitbucket workspace scopes; repository context comes through the approved remote/REST path.
- [ ] The demo Confluence pages, Jira issues, and public target repository can be seeded or recreated from instructions.
- [ ] A live generation call reaches the deployed fondof service through Forge Remote.
- [ ] Different source inputs produce materially different skills.
- [ ] The generated artifact references real repository conventions/files from the target repo.
- [ ] The generated skill is written to Confluence or another durable Atlassian artifact, not just displayed ephemerally.
- [ ] The Jira issue links to the skill and records an outcome.
- [ ] The app does not claim generated artifacts dynamically register as bundled Rovo skills.
- [ ] MCP/Rovo actions, if present, are callable from a custom agent or clearly testable surface.
- [ ] No private tokens, real private repositories, or secrets appear in fixtures, screenshots, or video.
- [ ] The video shows the full loop inside Atlassian, not only the existing Netlify product.

## 13. Submission copy skeleton

Use this as the Devpost starting point; replace bracketed text with measured facts.

> fondof turns organizational knowledge into repository-aware agent capability. Teams already write the lessons that matter in Confluence, track the work in Jira, and keep the implementation context in Bitbucket, but agents receive none of that context when they act. fondof extracts the useful practice from a source document, fits it to a target repository, writes the resulting skill back into the team's Atlassian workspace, and records whether it changed the work.
>
> The app is built on Atlassian Forge. It uses [Confluence/Jira/Rovo integration], Forge Remote, [static Rovo skill/actions/MCP], [Teamwork Graph integration], and repository context from a public Bitbucket fixture repository. The demo uses seeded fictional team knowledge, with live generation through the deployed fondof service.

## 14. Risks and kill criteria

| Risk | Mitigation / kill rule |
|---|---|
| Jira/Confluence/Bitbucket packaging is impossible in one app | Use the decided topology: one Jira+Confluence app, Bitbucket context through REST/remote service. Do not burn time trying to force workspace and site scopes into one manifest. |
| Output looks like a generic prompt/template | Require repo-specific references and a visible outcome. If generation cannot use real repository context by Dec 14, drop behind Ostryn. |
| Too many Atlassian surfaces | Pick one primary surface. Jira panel and graph ingestion are secondary. |
| Dynamic Rovo limitation makes the story confusing | State the static/generated distinction plainly in the UI and video. Do not hide it. |
| Remote service auth or tenant isolation is weak | Add verified invocation/auth before connecting real Atlassian content. For the hackathon, use only seeded fixture data. |
| Outcome proof is vague | Define the fixture task before building the UI. If no concrete before/after exists by Dec 15, reposition as skill generation only or drop behind Ostryn. |
| Graph/MCP work destabilizes the core | Cut bonus surfaces before cutting installation quality, writeback, or video clarity. |

## 15. Immediate next actions

1. Create the Forge app skeleton in `packages/atlassian-forge/` and prove installation on the free developer site.
2. Declare Jira-required/Confluence-optional compatibility in the manifest and verify that the chosen modules deploy before building the UI.
3. Choose the primary surface: Confluence generation action or Jira issue panel. Do not build both first.
4. Define the Forge Remote request/response contract for `composeRepoSkill`, including how the public Bitbucket fixture repository context is fetched.
5. Create the fixture source pages and sample repository task.
6. Implement writeback into a Confluence skill-library page before adding Rovo/graph bonuses.
7. Keep a dated decision log at the bottom of this file so the final Devpost writeup can explain what was built during Codegeist.

## Decision log

| Date | Decision | Reason |
|---|---|---|
| 2026-12-09 | fondof enters the Codegeist dual-track build alongside Ostryn. | Strong software-team fit, direct Rovo/skill relevance, existing extraction/fitting service. |
| 2026-12-09 | Primary Forge topology is Jira-required/Confluence-optional, with Bitbucket context through the remote/REST path rather than native Bitbucket modules. | Forge multi-app compatibility is limited to Jira/Confluence, site and workspace scopes cannot be mixed in one manifest, and the core demo must not depend on a second installation link. |
| 2026-12-14 | Run sheet reconciled with the published rules; category structure, required submission fields, participation-prize mechanics, and the Marketplace ticket path added. | The overview page alone showed only prizes, and three of these facts change how the entry should be packaged and sequenced. |
| 2026-12-14 | Vertical slice built as a Jira issue panel calling a new FIT-verified `POST /api/atlassian/compose`, sending the Confluence page **text** rather than a page URL. | Jira is the required install and carries the outcome; sending text keeps private wiki content out of the Worker's public fetch path and avoids a new SSRF surface; the FIT check binds the endpoint to one app id. |
| 2026-12-14 | Added three `action` modules (`forge-skill`, `publish-skill`, `record-outcome`) plus a `rovo:mcp` module that exposes them as tools. The panel and the actions share one implementation in `src/lib/flow.ts`. | This is the Best Agents / Best MCP bonus surface, and it is real rather than claimed: the bonus counts reusable `rovo:action` modules other agents can invoke. Sharing one flow keeps the agent surface from drifting from the panel. |
| 2026-12-14 | Added a bundled `rovo:skill` (`fondof-confluence-skill`) and a `rovo:agent` (`fondof skill builder`) that bind the three actions, with `app.rovo` staged as a manifest comment. | An agent that follows written instructions is what the Best Agents criteria actually reward, not just callable endpoints. The skill is static app code because Rovo bundles skills at deploy time — runtime-forged skills stay Confluence pages, so no dynamic-registration claim is made. `app.rovo` is required for both modules from 2027-01-05, but the current CLI schema rejects it, so committing it would block this week's deploy. |
| 2026-12-14 | Published skill pages became adoption-ready templates: metadata table, one copyable `SKILL.md` block, adoption steps, then the rendered body. | An artifact nobody can pick up is not a reusable skill. The `SKILL.md` frontmatter is composed from artifact metadata (name slug, description, source, repo, hash) rather than taken from model output, so the copyable block is valid YAML without trusting the model. |
| 2026-12-14 | Registered the initial app (`ari:cloud:ecosystem::app/c25a07f2-392b-41dc-b08d-47352effc33a`, later retired and deleted on 2026-12-21) and deployed v2.0.0 (superseded by v3.0.0 on `ec8e7120`) to `development`; the real deploy is now part of the gate. | The offline manifest validator passed while `forge lint` and the bundler still rejected the app five times over: the JSX panel missing from `tsconfig.json`, `noEmit` blocking ts-loader, an undeclared `@forge/bridge`, the missing granular `read:page:confluence` scope, and a `storage` residency block whose operation was not declared. Only the real pipeline proves an app ships, so it must run before any demo recording. |

## 2026-12-18 update — fondof moved to papaandthejimjams (separate from Ostryn/ungethe)

- Forge CLI logged in as `papaandthejimjams@gmail.com` (scoped API token, all Forge scopes).
- New developer space `fondof-space` (id `6d6c6596-9bda-4a16-9027-78729cb0d95a`); new app registered: `ari:cloud:ecosystem::app/ec8e7120-b470-4d9a-9661-f2bcda23ec4c` (manifest.yml updated; old `c25a07f2` was later uninstalled from vkpd and deleted on 2026-12-21, along with the empty fondof-console space).
- Deployed v2.1.0 (later superseded by v3.0.0 on `ec8e7120`) to **development and production**; `SKILL_SPACE_KEY=ENGS` set on both.
- Demo site provisioned: `one-atlas-z5t5j.atlassian.net`; app installed in Jira + Confluence (development AND production envs); fondof issue panel verified on CLSD-6.
- Devpost CodeGeist draft staged (all fields filled; App ID = ec8e7120); final submit blocked only on the installation-link URL.
- Remaining: (1) enable Distribution → Sharing on ec8e7120 (console must see fondof-space — link it to an org first) and paste the `console/install/...?signature=...` link into the Devpost form; (2) set Worker secret `FONDOF_FORGE_APP_ID=ari:cloud:ecosystem::app/ec8e7120-...` (Cloudflare token needs Workers Scripts:Edit; current OAuth token gets 10000) so FIT calls from the new app id pass.

## 2026-12-21 update — submitted, fixed, verified live

- Submitted `fondof` to Devpost (5/5 steps); install link uses `ec8e7120` with Distribution set to "Sharing with anyone" (Jira + Confluence).
- Worker secret `FONDOF_FORGE_APP_ID` set in ungethe's Cloudflare account (trustfall); worker version `35aa6981` is healthy.
- Fixed the blank Jira panel: added the missing `ForgeReconciler.render(<App />)` call and pinned React 18.3.1 to match `@forge/react`'s reconciler. Deployed v2.4.0, verified the panel renders live.
- Migrated publish to Confluence REST API v2 (`POST /wiki/api/v2/pages`) because v1 create returns 410 Gone for apps; added `write:page:confluence` + `read:space:confluence` scopes, deployed v3.0.0 (major-version approval) to production + development, and upgraded both installations.
- End-to-end live proof on 2026-12-21: CLSD-6 forged skill `013df6c2040b` from ENGS page 2523148 fitted to `udirobert/fondof` → published ENGS page 4194306 → issue link comment → outcome recorded. Screenshots: `docs/codegeist-assets/`.
- Second live run on CLSD-6 used ENGS page 2523162 (Dashloop Synchronization Architecture) → distinct skill `67da15b7f469` (Real-Time Synchronization with WebSockets and CRDTs) → ENGS page 4227074 + issue comment + outcome; confirms different sources produce materially different fitted skills.
- Third live run (recorded for the demo): ENGS page 2523156 (e-Trace Bug Reporting Process) → skill `0858a6c59e19` (*Reproducible Bug Reporting for Fondof*) → ENGS page 4259842 → issue comment → outcome recorded on CLSD-6; three different pages produced three distinct fitted skills.
- Devpost refreshed: story leads with the product one-liner, the live three-run verification (v3.0.0, 278 tests), an explicit contrast with Rovo Q&A/decision-check apps, a 2-minute judge test path, and honest Best Agents/MCP evidence. Additional info testing instructions, tech requirement and track rationale updated to match. Bonus selection stays **Best Agents** (Devpost's form allows one bonus selection); `rovo:mcp` tools are documented as supporting evidence.
- Demo video replaced with a 63s **live screen capture** of the third run: https://youtu.be/9Wfwj8cXiSs (public; also saved at `docs/codegeist-assets/fondof-codegeist-demo.mp4`). New evidence screenshots: `10-third-run-confluence.jpg`, `11-third-run-outcome.jpg`.
- `forge lint` clean; manifest confirmed to declare `app.rovo` (tag `fondof`), `rovo:agent`, `rovo:skill`, three `action`s and `rovo:mcp`.
- Devpost gallery expanded from 11 to **13 images** with the third live-run screenshots: photo `6252577` (ENGS page `4259842`, “Third live run: Reproducible Bug Reporting for Fondof published on ENGS 4259842”) and photo `6252578` (CLSD-6 outcome, “Third live run: outcome recorded on CLSD-6”).
- Final judge-path check: an unauthenticated request to public entry `https://devpost.com/software/fondof` returns HTTP 200 with all 13 gallery images, both new captions, the embedded 63s video `9Wfwj8cXiSs`, and no old video; the stored submission fields still show **Apps for Software Teams**, bonus **Best Agents - Rovo/Assignable agents**, and the signed Forge install link (`ec8e7120-…`, `product=jira&product=confluence`), which resolves to the live **fondof** developer-console listing with Jira/Confluence permissions and no error. At that point, a second clean-site install on a fresh Atlassian site remained optional and had not yet been performed.
- Full test suite: **278 passing tests / 36 files**; focused Forge+API suite 69 tests. Frontrunner round complete.
- **Final film replacement:** on 2026-12-21 the 63s screen capture was superseded by the approved **95s narrated judge film** at https://youtu.be/Nfxx7p2YvE4 (public YouTube, 1920×1080 60fps, 35 caption groups, seven beats, ElevenLabs Eleven v4 River narration, normalised to −16.0 LUFS / −0.6 dBFS true peak). `docs/codegeist-assets/fondof-codegeist-demo.mp4` was replaced with this master; the earlier 63s render remains in git-ignored build cache only.
- **Devpost in-place refresh:** updated the existing submission (not a new entry) to embed https://youtu.be/Nfxx7p2YvE4, added the corrected 95s narrated-film wording, and removed the old 63s/live-screen-capture copy. The public page `https://devpost.com/software/fondof` was verified to embed `Nfxx7p2YvE4` with no `9Wfwj8cXiSs` / 63s text; 13 gallery images, category **Apps for Software Teams**, bonus **Best Agents**, and the signed Forge install link are unchanged.
- **Repo doc sync:** `README.md`, `docs/forge-app.md`, and `docs/codegeist-story.md` now point to the 95s film; ElevenLabs v4 defaults and the multi-key quota fallback are documented in `docs/video-pipeline.md` and implemented in `scripts/elevenlabs-tts.mjs`. The old 63s YouTube video was set to unlisted after the Devpost switch.
- **Clean-site judge hardening (later on 2026-12-21):** installed the signed-link app on a fresh Jira + Confluence site `papasworkspace-25857694.atlassian.net`; created SD page 917505 and Jira KAN-2; added the panel via View app actions → fondof. Forge succeeded in 6.0s (skill `6faef35bf34c`, *Failing Regression Test First*), Record outcome in 1.2s, and the first Publish attempt exposed a clean-site bug: `Confluence space ENGS was not found on this site`.
- **Fix deployed v3.1.0 to production and development:** publish now treats `SKILL_SPACE_KEY` and `SKILL_LIBRARY_PAGE_ID` as optional overrides, falls back to the source page's space then the first usable site space, and retries at the space root when the configured parent is invalid. Added 8 pure tests in `packages/atlassian-forge/src/lib/flow.test.ts`; `forge lint` clean, `tsc` clean, full suite 286 tests / 37 files passing. Re-tested clean site: Publish in 2.4s created SD page 950274 and linked KAN-2; Record outcome posted a second comment. Screenshot: `docs/codegeist-assets/12-clean-site-verified.png`.
- **Live Rovo agent/action proof:** on demo site, fresh issue CLSD-8 showed `fondof skill builder` in Rovo Recommended agents; the agent proposed `forge-skill` for ENGS 2523148 + `udirobert/fondof` + CLSD-8, after Confirm selected showed "Invoking tool: Forge a skill from a Confluence page", returned skill *Bug Reporting for Fondof*, and paused for publish approval (not approved). Screenshot: `docs/codegeist-assets/13-rovo-live-agent.png`.
- **Devpost refresh:** updated the public story and judge testing instructions to v3.1.0, clean-site proof, live Rovo invocation, panel add step on fresh issues, and 286 passing tests.
- **Rovo live loop completed (21 Dec 2026):** on CLSD-8, the installed `fondof skill builder` agent forged *Bug Reporting for Fondof*, then after explicit issue-key scoping ran `publish-skill` live → ENGS page 4784130 linked on CLSD-8, and `record-outcome` recorded the outcome on CLSD-8. All three actions are now proven through both the Jira panel and a live Rovo agent. Screenshot: `docs/codegeist-assets/14-rovo-live-publish-outcome.png`.
- **Worker judge hardening (v6d87d6be):** `/api/atlassian/compose` now verifies the FIT before rate limiting and buckets verified calls per Forge installation (120/hour) instead of `CF-Connecting-IP`, preventing shared Atlassian egress IPs from throttling judges. Added 3 regression tests in `packages/api/src/routes/atlassian.test.ts`; deployed to Cloudflare Worker `fondof-api`, health 200; invalid FIT returns 401 with no limiter bucket.
- **Devpost final refresh:** story expanded to ~16.4k chars, testing instructions 2,406 chars, gallery expanded from 13 to 15/15 images (photo `6255404` clean-site KAN-2; photo `6255405` live Rovo loop). Story and testing instructions now state the full Rovo forge → publish → outcome proof, clarify that outcome receipts are operator-entered (not automatically verified code impact), and cite 289 passing tests.
- **Final post-hardening verification:** full suite **289 tests / 38 files passing**; public Devpost page returns 15 gallery images with clean-site and live Rovo captions, the full Rovo story, receipt caveat, current 95s film, and no stale Rovo claims; submission remains **SUBMITTED, 5/5 steps done**; Worker health 200; YouTube oEmbed 200.

- **Evidence-backed receipts + panel v3.3.0 (21 Dec 2026):** added optional https `evidenceUrl` and `proof` to panel, resolver, `record-outcome` action, manifest, bundled SKILL and Jira ADF receipt; redesigned panel into a guided Forge → Publish → Outcome flow with progress state, collapsed source after forge, one primary next action, receipt card, and secondary raw markdown. Added 6 pure tests in `packages/atlassian-forge/src/lib/outcome.test.ts`; deployed v3.2.0 then v3.3.0 (progress-label fix) to production and development; `forge lint` clean; `tsc` clean.
- **Worked PR/test example (PR #1 merged):** fixed a real `decodeEntities` crash on malformed out-of-range/surrogate numeric entities (`RangeError: Invalid code point 99999999`); regression test red→green; PR #1 opened and merged as `befca39`. On fresh Jira issue CLSD-9, panel forged *Clearly Document the Environment and Use Complete Sentences for Bug Reporting* (`c9133ff288cb`) from ENGS 2523148 → published ENGS page 4325380 → recorded evidence-backed receipt linking PR #1 and red→green focused test proof; Jira REST verified both comments. Screenshot: `docs/codegeist-assets/15-worked-pr-receipt.png`. PR branch suite 290/38; repo after panel/receipt tests **296 tests / 39 files passing**.
- **Panel/evidence Devpost refresh + final verification:** story now 16,651 chars with the worked CLSD-9 → PR #1 application, structured receipt fields, 296 tests, and no stale “free text / future work” caveats; Additional info testing field 2,736 chars (plus refreshed prior-work, tech-requirement, category-rationale, and challenges fields); public entry verified with 15 gallery images, current 95s film, worked/PR/296 claims, and no stale claims; submission **SUBMITTED, 5/5 steps done**. PR #1 merged as `befca39`; Forge v3.3.0 production/development, `forge lint` clean; full suite **296 tests / 39 files passing**.

- **Rovo issue-context hardening + v3.4.0 (21 Dec 2026):** `actions-args.ts` now resolves the invoking Jira issue first and fails closed with `Issue mismatch` when an explicit `issueKey` conflicts, instead of writing to the wrong issue. Updated the Rovo agent prompt and bundled `SKILL.md` to omit `issueKey` on an issue, never pick issues from a list, and verify returned issue keys. Added two focused tests in `actions-args.test.ts` (13/13 pass); Forge typecheck passed; `forge lint` clean; deployed v3.4.0 to production and development. Full suite **298 tests / 39 files passing**.
- **External-agent proof (21 Dec 2026):** saved the exact forged `SKILL.md` from ENGS 4325380 and ran Claude Code 2.1.331 / Sonnet with project-only settings on a `decodeEntities` fixture, without and with the skill. Both fixed the bug and passed 6/6 tests; the with-skill run explicitly invoked `Skill({"skill":"clearly-document-the-environment-and-use-complete-sente"})` and produced `BUG_REPORT.md` with the forged exact environment fields (`OS: darwin (Darwin 27.2.0)`, `Browser: Not applicable (server-side)`, `Node.js: v26.13.0`, `vitest: 4.1.10`), while baseline guessed the format and omitted Browser. Honest boundary: measured difference is which practice was loaded/applied, not automatic causal impact. Documented in `docs/external-agent-proof.md` and `docs/codegeist-assets/16-external-agent-proof.png` (1920×1080).
- **Combined film + Devpost refresh (21 Dec 2026):** added a 54.4s narrated v3.3 addendum and combined it with the original 95s film into a 2:29.5 1920×1080 60fps master (git-ignored build output at `videos/codegeist-addendum/assets/fondof-codegeist-v33-combined.mp4`); uploaded as public YouTube `sTz__BzpdgM` (oEmbed 200). Rewrote public story top to lead with the Rovo Studio wedge, CLSD-9 → PR #1 red→green proof, external-agent proof, and updated film; added issue-anchoring section. Updated testing instructions and category rationale. Replaced Devpost video URL with `https://youtu.be/sTz__BzpdgM`; replaced two oldest gallery photos (`5247308`, `5250805`) with `6256179` (worked receipt) and `6256181` (external-agent proof), captioned. Public page verified to embed `sTz__BzpdgM` and show 15 gallery images + new story; bonus remains single-select **Best Agents** (Devpost cannot add a second bonus); submission **SUBMITTED, 5/5 steps done**. Final in-place sync: story saved at 20,667 chars with the **Hardened Rovo issue anchoring (v3.4.0)** section, testing instructions updated to v3.4.0, and public page verified to embed only `sTz__BzpdgM`, show the wedge/proofs/issue-anchoring/298-test claims and both new captions, with no broken local proof-doc link.
- **Panel polish + Devpost refresh (v3.5–v3.6, 22 Dec 2026):** redesigned the Jira panel around the portable `SKILL.md` artifact: warm artifact/receipt cards, one header status, three-step tracker (Forge → Review & publish → Receipt), canonical `portableMarkdown` from `skillMarkdown()` for preview/copy with manual fallback, prefilled Re-forge/Update-receipt edits, and a structured receipt card. Added `panel-view.ts` + 8 tests and `panelPayload` tests; full suite **308 tests / 40 files**; Forge typecheck + `forge lint` clean; deployed v3.6.0 to development and production. Live CLSD-9 verified one status tag, one Portable tag, canonical preview/copy fallback (auto-opens preview), receipt prefill, and Save receipt label; CLSD-7 had no panel attached so source prefill remains unit-tested. Refreshed gallery screenshots `15-worked-pr-receipt.png`, `17-portable-skill-preview.png`, `18-prefilled-receipt-edit.png`. Devpost in-place refresh: replaced photo IDs `6224448`, `6224449`, `6256179` with `6257738` (worked v3.6 receipt), `6257739` (canonical preview), `6257740` (receipt edit), keeping 15 images; synced the 22,120-char story with the v3.5–3.6 panel section and 308/40 claims; updated prior-work, testing, and tech-requirement answers to v3.6.0; public page verified with new section/captions, only film `sTz__BzpdgM`, and submission **SUBMITTED, 5/5 steps done**. Added a narrow Jira & Confluence landing callout to `fondof.netlify.app`; fixed the pre-existing web typecheck errors blocking Netlify builds (added a React 19/R3F JSX declaration and bridged wagmi's hoisted React 18 children type). Web `tsc --noEmit` and `pnpm --filter @fondof/web... run build` pass. Kept the verified public film unchanged (panel polish adds no new demo narrative beyond the addendum already shown); root `pnpm typecheck` still fails in pre-existing `packages/core`/shared resolution.
- **Panel workflow + Rovo alignment (v3.7.0, 22 Dec 2026):** removed the redundant panel header status chip and duplicate section heading so the three step tags are the single progress rail; added inline Confluence URL/`owner/name` validation and a best-effort recent Confluence pages picker; added an **Apply in your agent** checklist after publish with install path and copyable starter prompt tied to the issue (manual copy fallback); receipt shows descriptive evidence labels (GitHub PR/commit/CI, GitLab MR/commit/pipeline) with inline invalid-URL feedback and tighter operator-recorded wording; Rovo/MCP actions return artifact-first summaries, bounded `preview` (portable SKILL.md instead of raw markdown), `issueUrl`, publish target, and handoff details, with bundled `SKILL.md` and agent prompt aligned to panel labels. Extended `skill-page`, `panel-view`, and `actions-args` tests; full suite **318 tests / 40 files**; Forge typecheck and `forge lint` clean; deployed v3.7.0 to development and production; live CLSD-9 verified one step rail, no status chip, `Apply in your agent` card with install path and starter prompt, `Pull request udirobert/fondof#1` evidence label, and copy-prompt manual fallback.
- **Final confidence pass (v3.8–v3.9, 22 Dec 2026):** wrapped the **Apply in your agent** starter prompt in a monospace `CodeBlock` so long URLs are fully visible; fixed the Recent Confluence pages picker to use the Confluence list response's root `_links.base` with a canonical `/pages/<id>` fallback when an item's `webui` link is a space overview; extracted Rovo response builders and recent-page mapping to `action-results.ts` with 10 contract tests. Full suite **328 tests / 41 files**; Forge typecheck and `forge lint` clean; deployed v3.9.0 to development and production. Live clean-site checks on `papasworkspace-25857694.atlassian.net`: KAN-3 verified inline URL/repo validation, forge from SD page 917505, publish to SD page 1114114, handoff card with wrapped starter prompt, inline invalid `http://` evidence blocking, valid PR evidence label, and receipt; KAN-4 verified the recent picker filled a page and forged, and an unreadable page URL reported the 404 read error. Live Rovo checks on demo-site fresh issue CLSD-10 with the updated actions: forge returned the artifact-first summary with collapsible preview, publish returned skill page ENGS 5046274 + install path + starter prompt, and record-outcome posted the labeled operator-recorded receipt comment. Devpost in-place refresh: synced the 25,959-char story and additional-info answers 6/8/10 to v3.9.0 / 328-41 / live KAN-3, KAN-4, CLSD-10; replaced gallery photos `6258378`, `6258387`, `6258388` with `6258533` (worked v3.9 receipt), `6258535` (preview), `6258542` (prefilled receipt edit) with v3.9 captions; public page verified with new photo IDs/captions, no old IDs, confidence section + KAN-3/CLSD-10/5046274, and submission still **SUBMITTED, 5/5 steps done**. The Rovo conflicting-explicit-`issueKey` `Issue mismatch` guard remains covered by `actions-args.test.ts` (not separately re-run live in Rovo during this pass).

## Account ownership map (no-overlap rule)

- **fondof is owned by `papaandthejimjams@gmail.com`**: Forge app `ec8e7120-…`,
  Devpost entry, demo site `one-atlas-z5t5j`, Forge CLI login for deploys.
- **Ostryn (sibling submission) is owned by `ungethe@gmail.com`**: Forge app
  `382b4bcf-…`, its Devpost entry, GitHub `sneldao/ostryn`.
- **Known, accepted overlap:** the worker secret `FONDOF_FORGE_APP_ID` lives in
  ungethe's Cloudflare account (trustfall) while fondof is papa's submission —
  a team-member infrastructure account, not a second submission. Set 2026-12-21;
  see the 2026-12-18 entry above.
- **Mirror-image note (Ostryn):** Ostryn's Fly.io audit service runs under papa's
  Fly account (org "Papa Jams") while Ostryn is ungethe's submission. Documented
  in ostryn `docs/codegeist-ops-runbook.md`.
