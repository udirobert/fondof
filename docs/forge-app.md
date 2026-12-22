# fondof Forge app (Codegeist 2026)

The Atlassian surface for fondof: a Jira issue panel that turns a Confluence page
into a repository-fitted agent skill, writes it back into a Confluence skill
library as an adoption-ready template page, links it on the issue, and records
what applying it changed. The same
flow is exposed as three Rovo actions — available to Rovo agents and as MCP
tools — so an agent can run it without opening the panel.

**State:** registered and deployed to **production and development** (v3.9.0)
— `ari:cloud:ecosystem::app/ec8e7120-b470-4d9a-9661-f2bcda23ec4c`, `forge lint`
clean — and installed in Jira + Confluence on `one-atlas-z5t5j.atlassian.net`
and on the clean judge site `papasworkspace-25857694.atlassian.net`.
Distribution is set to "Sharing with anyone" for the judge install link.

Verified end-to-end on 2026-12-21 on CLSD-6:

1. **Forge skill** read ENGS page 2523148 and returned a repo-fitted skill
   (`013df6c2040b`, fitted to `udirobert/fondof`) through the FIT-verified
   Worker route (version 6d87d6be, `status: ok`; verified Forge Remote traffic is
   rate-limited per installation, not shared client IP).
2. **Publish to Confluence** created ENGS page 4194306 ("Skill — Clear Bug
   Reporting with fondof") and commented the link on the issue.
3. **Record outcome** added the structured operator-recorded receipt comment on
   the issue (optional https evidence link and proof line supported) and stored
   it in Forge storage.

A second live run on the same issue used *Dashloop Synchronization Architecture* (ENGS 2523162) and produced a materially different skill — *Real-Time Synchronization with WebSockets and CRDTs* (`67da15b7f469`) — published as ENGS page 4227074 with its own recorded outcome. A third live run on 21 Dec 2026, shown in the narrated judge film, used *e-Trace Bug Reporting Process* (ENGS 2523156) and produced *Reproducible Bug Reporting for Fondof* (`0858a6c59e19`), published as ENGS page 4259842 with its outcome recorded. Three different source pages produced three distinct fitted skills.

A **clean-site judge run** on 21 Dec 2026 on `papasworkspace-25857694.atlassian.net` (Jira + Confluence installed through the signed Devpost link) proved a fresh site works without demo configuration. On fresh issue KAN-2, using Confluence page 917505 (SD space, *Incident Review Practice (Clean-Site Test)*) and repo `udirobert/fondof`: **Forge skill** finished in 6.0s and returned *Failing Regression Test First* (`6faef35bf34c`); **Publish to Confluence + link issue** finished in 2.4s and created SD page 950274 with a link comment on KAN-2; **Record outcome** finished in 1.2s and posted the outcome comment. That run exposed the hard-coded ENGS space failing on a fresh site; v3.1.0 makes `SKILL_SPACE_KEY` and `SKILL_LIBRARY_PAGE_ID` optional overrides, falls back to the source page's space (then the first usable site space), and retries at the space root when a configured parent page is invalid. Screenshot: `codegeist-assets/12-clean-site-verified.png`.

A **worked application** on 21 Dec 2026 on fresh issue CLSD-9 forged *Clearly Document the Environment and Use Complete Sentences for Bug Reporting* (`c9133ff288cb`) from ENGS 2523148, published [ENGS page 4325380](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4325380/Skill+Clearly+Document+the+Environment+and+Use+Complete+Sentences+for+Bug+Reporting), and recorded the new evidence-backed receipt: [PR #1](https://github.com/udirobert/fondof/pull/1), with proof that the focused regression test failed before (`RangeError: Invalid code point 99999999`) and passed after, plus full suite 290/38 at PR time. PR #1 fixed out-of-range/surrogate numeric-entity handling in `decodeEntities`, was merged as `befca39`, and the repo suite is 328/41 after the panel/receipt, issue-context, panel-view, and action-result contract tests. Screenshots: `codegeist-assets/15-worked-pr-receipt.png`, `17-portable-skill-preview.png`, `18-prefilled-receipt-edit.png`.

A **Rovo issue-context hardening pass** (v3.4.0) makes the invoking Jira issue authoritative: an explicit `issueKey` that conflicts with the invoking issue now fails closed with `Issue mismatch` instead of writing to another issue, the Rovo agent prompt tells the agent to omit `issueKey` when invoked from an issue, never pick an issue from a list, and verify the returned issue key, and the bundled skill documents the same anchoring rule. Focused action-arg tests are 13/13; full suite 298/39; deployed to production and development v3.4.0 after a clean `forge lint`.

A **panel UX pass (v3.5–v3.6, 21–22 Dec 2026)** made the portable skill the centerpiece of the Jira panel: a two-card warm surface, one header status, a three-step tracker (`Forge`, `Review & publish`, `Receipt`), canonical `SKILL.md` preview generated from `skillMarkdown()` (the same markdown the Confluence page contains), copy with a manual fallback, prefilled Re-forge and Update-receipt edits, a structured receipt card, and one primary action per state. Added `panel-view.ts` pure view-model tests and `panelPayload` tests in `skill-page.test.ts`; Forge typecheck and `forge lint` clean; deployed v3.6.0 to production and development. Screenshots: `17-portable-skill-preview.png`, `18-prefilled-receipt-edit.png`.

A **panel/agent alignment pass (v3.7.0, 22 Dec 2026)** simplified the panel to one step rail (removed the redundant header status chip and duplicate section heading), added inline Confluence URL and `owner/name` validation plus a best-effort Recent Confluence pages picker, and added a post-publish **Apply in your agent** checklist with the install path and a copyable starter prompt tied to the issue (manual copy fallback included). The receipt shows descriptive evidence labels for GitHub PRs/commits/CI runs (and GitLab MRs/commits/pipelines) and tighter operator-recorded wording. Rovo/MCP responses now lead with the artifact-first summary, return the portable SKILL.md as `preview` instead of dumping raw markdown, include `issueUrl`, publish target, and handoff details, and the bundled skill/agent prompt use the same labels as the panel. Extended tests across `skill-page`, `panel-view`, and `actions-args`; full suite **318 tests / 40 files**; Forge typecheck and `forge lint` clean; deployed v3.7.0 to development and production; verified live on CLSD-9 (single step rail, handoff card and starter prompt, descriptive PR evidence label, no status chip).

A **confidence pass (v3.8–v3.9, 22 Dec 2026)** fixed two issues found during final live checks: the long starter prompt in **Apply in your agent** now renders in a wrapping monospace `CodeBlock` instead of clipping, and the Recent Confluence pages picker now maps pages using the list response's root `_links.base` with a canonical `/pages/<id>` fallback when the item's `webui` link is a space overview. Rovo response construction and recent-page mapping moved into `action-results.ts` with 10 contract tests; full suite **328 tests / 41 files**; Forge typecheck and `forge lint` clean; deployed v3.9.0 to development and production. Live checks on the clean judge site: KAN-3 (inline URL/repo validation, forge, publish to SD page 1114114, handoff card, invalid `http://` evidence blocked inline, valid PR evidence label, receipt recorded) and KAN-4 (recent picker fills a page and forges; readable-format nonexistent page shows the 404 read error). On the demo site, fresh issue CLSD-10 ran the updated `fondof skill builder` Rovo agent through forge → publish → record-outcome: artifact-first summary with collapsible preview, publish details with skill page (ENGS page 5046274)/install path/starter prompt, and a labeled operator-recorded receipt comment. The conflicting-explicit-`issueKey` `Issue mismatch` guard remains covered by `actions-args.test.ts`.

Screenshots of the three CLSD-6 runs, the clean-site run, the live Rovo loop, the worked CLSD-9 receipt, and the external-agent proof card (`16-external-agent-proof.png`) are in [`codegeist-assets/`](codegeist-assets/). The current public film is the 2:29 combined cut at https://youtu.be/sTz__BzpdgM (original 95s narrated film: https://youtu.be/Nfxx7p2YvE4; local masters are git-ignored build outputs: `codegeist-assets/fondof-codegeist-demo.mp4` for the 95s cut and `videos/codegeist-addendum/assets/fondof-codegeist-v33-combined.mp4` for the combined cut). External-agent method and excerpts: [`external-agent-proof.md`](external-agent-proof.md).
The Worker route `POST /api/atlassian/compose` is deployed and live.

## What it does

```text
Confluence page ─read by app─▶ Forge function
                                  │  FIT-signed Forge Remote call
                                  ▼
                        POST /api/atlassian/compose   (fondof Worker)
                          ├─ extract ideas from page text
                          ├─ fit to the target repository's stack
                          └─ return markdown + skill hash
                                  │
        ┌─────────────────────────┴──────────────────────────┐
        ▼                                                    ▼
Confluence skill page                              Jira issue comment
(template + copyable SKILL.md)            (ADF, links the page)
                                  │
                                  ▼
             outcome recorded on the issue (operator receipt + optional evidence/proof)
```

The Jira panel follows a guided **Forge → Review & publish → Receipt** flow: once a skill is forged, the source form collapses but Re-forge prefills it, preview is open so the canonical `SKILL.md` can be reviewed/copied before publishing, the next incomplete step is the primary action, and the outcome is a structured receipt card with evidence/proof and a prefilled edit form.

## Deliberate design choices

| Choice | Why |
|---|---|
| Page **text** is sent to the Worker, not a page URL | The Worker never needs Confluence credentials, keeps its existing SSRF-guarded fetch untouched, and private wiki content never enters a public URL-fetch path. |
| `POST /api/atlassian/compose` verifies the Forge Invocation Token | Trust comes from Atlassian's JWKS plus `FONDOF_FORGE_APP_ID`, not from a shared secret in the bundle. Without the env var the route rejects everything. |
| Remote declared `operations: [compute, storage]`, `inScopeEUD: false` | Page text is processed, not stored, remotely — so the app stays eligible for data-residency PINNED status. `storage` is listed only because the residency block is a storage declaration; `forge deploy` rejects it otherwise. |
| Generated skills stay private | No public skill-pool record is written. The artifact is a tenant Confluence page plus Forge storage. |
| No dynamic `rovo:skill` claim | A generated skill cannot become a bundled `rovo:skill` at runtime. The honest story is a **static** bundled `rovo:skill` plus `rovo:agent` over the actions, with runtime artifacts remaining copyable Confluence pages. |
| Outcome evidence is linked, not auto-claimed | The outcome comment carries an optional https PR/commit/CI link and one-line proof, with an explicit “Operator-recorded receipt … not automatically verified impact” label. |
| Jira required, Confluence optional | One install link. Bitbucket context arrives through the remote service's GitHub detection, not workspace scopes in this manifest. |

## Rovo actions and MCP tools

Three `action` modules call the same functions as the panel (`src/index.ts`
exports both the resolver handler and the action handlers; the logic itself is
in `src/lib/flow.ts`, so there is one implementation, not two):

| Action | Verb | Does |
|---|---|---|
| `forge-skill` | CREATE | Reads a Confluence page, fits a skill to a repo, stores it, returns the artifact-first summary and a bounded portable `SKILL.md` preview. |
| `publish-skill` | CREATE | Writes the stored skill into the Confluence skill library and comments the link on the issue. |
| `record-outcome` | UPDATE | Comments an operator-recorded receipt of what applying the skill changed, with optional https evidence link and proof line. |

The `rovo:mcp` module lists those three action keys under `tools`, which makes
them available to custom agents in Rovo Studio and — once an admin enables
external exposure for this app — to MCP clients such as Claude or Cursor at
`https://mcp.atlassian.com/forge/<appId>`.

`app.rovo` metadata (`tag: fondof`) ships in the manifest. CLI 16.2.0 accepts it
and `forge lint` passes; the offline `pnpm lint:manifest` check pinned here
(`@forge/manifest` 13.10.0) still reports it as an additional property, so the
real CLI is authoritative for deploy.

**Ids are resolved, not assumed.** Rovo passes declared inputs at the top level
plus a deterministic `context` object. `src/lib/actions-args.ts` prefers a valid
input, then the Jira context issue key, then the `/browse/KEY-123` URL, and
otherwise throws with instructions rather than guessing. When the action runs
while the user is viewing a Confluence page, the context `contentId` is used as
the page to read, so "forge a skill from this page" needs no arguments.

### Bundled skill and agent

`skills/fondof-confluence-skill/SKILL.md` is the static `rovo:skill`. It lists
the three action keys in both `allowed-tools` and `dependencies.tools`, then
states the order of operations, which inputs may be omitted, what each response
field means, and which error messages mean "ask the user" versus "stop". The
`rovo:agent` module (`fondof skill builder`) binds that skill plus the three
actions with a prompt and conversation starters, making the pair reachable from
the Rovo chat panel, the `/ai` tools, and Jira/Confluence automation.

This is the honest shape of the bonus surface: the skill is app code that ships
with the deploy. A skill forged at runtime stays a Confluence page, because Rovo
bundles skills at deploy time — a tenant-generated artifact cannot become one.

**Live Rovo loop (21 Dec 2026).** On `one-atlas-z5t5j`, the installed
`fondof skill builder` agent appeared in Rovo's Recommended agents on a fresh
issue CLSD-8. It proposed the `forge-skill` action with ENGS page 2523148, repo
`udirobert/fondof`, and issue `CLSD-8`. After **Confirm selected**, Rovo
displayed *Invoking tool: Forge a skill from a Confluence page* and returned
the forged skill *Bug Reporting for Fondof*. After explicit issue-key scoping,
Rovo then ran the remaining actions live: `publish-skill` created
[ENGS page 4784130](https://one-atlas-z5t5j.atlassian.net/wiki/spaces/ENGS/pages/4784130/Skill+Bug+Reporting+for+Fondof)
and linked CLSD-8, and `record-outcome` recorded the outcome on CLSD-8. All three
reusable actions are now proven both through the Jira panel and through a live
Rovo agent. Screenshots: `codegeist-assets/13-rovo-live-agent.png` and
`codegeist-assets/14-rovo-live-publish-outcome.png`.

Two honest constraints:

- An action is not an authorization boundary. Actions run as the app, so the
  Atlassian APIs enforce the app's own access, and inputs are never trusted for
  permission checks — the same page-visibility rule as the panel applies.
- Agents triggered by automation rules will not invoke `CREATE`, `UPDATE`,
  `DELETE`, or `TRIGGER` actions. This is platform behavior, so the panel stays
  the surface for automation-driven work.

## Setup

**Use Atlassian's CLI, not whatever `forge` is on your PATH.** On this machine
`forge` resolves to an unrelated agent tool that has no `deploy` or `register`
command. The scripts in this package call `npx @forge/cli …` so the right binary
is always used; to run it yourself, use `npx @forge/cli <command>` or install it
globally with `npm i -g @forge/cli`.

### 1. Register the app (done)

The app is registered in the **fondof-space** developer space (owned by
papaandthejimjams) and its id is in `manifest.yml`:

```text
ari:cloud:ecosystem::app/ec8e7120-b470-4d9a-9661-f2bcda23ec4c
```

That exact string is what `FONDOF_FORGE_APP_ID` on the Worker must contain, or
every remote call is rejected with 401. Re-registering is only needed for a
second, separate app:

```bash
cd packages/atlassian-forge
npx @forge/cli register <app-name> --non-interactive \
  -s <developer-space-id> -y     # forge developer-spaces list
```

### 2. Configure where skills land (optional)

No variables are required. By default publishing uses the source page's space,
then the first usable non-personal space on the site. Set these only to pin a
different skill library or parent page; a missing space or invalid parent page is
ignored so a fresh install can still publish.

```bash
npx @forge/cli variables set SKILL_SPACE_KEY ENG              # optional override
npx @forge/cli variables set SKILL_LIBRARY_PAGE_ID 123456789  # optional parent page id
```

### 3. Deploy and install

```bash
npx @forge/cli deploy
npx @forge/cli install   # pick the Jira site; prints the installation link
```

The install link is what judges use. Jira is the required product; Confluence is
optional, so install into a site that has both to exercise the full loop.

Both `npx @forge/cli deploy -e production` and `-e development` have succeeded
here (v3.9.0). Scope changes require `--approve MAJOR_VERSION_RULE` on deploy
and `forge install --upgrade` for each product on an existing site.

### What a real `forge deploy` catches that the offline check does not

`pnpm lint:manifest` validates the manifest alone, and it passed while the app
still could not ship. The real pipeline — `forge lint`, then `ts-loader`
bundling — found five separate blockers, all now fixed:

| Error | Cause | Fix |
|---|---|---|
| ESLint could not resolve `parserOptions.project` for `src/frontend/index.jsx` | `tsconfig.json` only included `src/**/*.ts` | included the JSX panel and set `allowJs` |
| `TypeScript emitted no output for src/index.ts` | `noEmit: true` stopped ts-loader writing the bundle | removed `noEmit`; the `typecheck` script passes `--noEmit` instead |
| Can't resolve `@forge/bridge` | imported by the panel but never declared | added as a dependency |
| `GET /pages/{id}` requires `read:page:confluence` | v2 page reads need the granular scope, not just `read:confluence-content.all` | added the scope |
| Remote defined `storage` but it was not in `operations` | the residency declaration is a storage statement | added `storage` next to `compute` |

With CLI 16.2.0 the `app.rovo` block is accepted and `forge lint` reports no
issues. Confluence page creation uses REST API v2 (`POST /wiki/api/v2/pages`)
with `write:page:confluence` and `read:space:confluence`, because the v1
`/wiki/rest/api/content` create endpoint now returns HTTP 410 Gone for apps.
The panel pins React 18 to match `@forge/react` and calls
`ForgeReconciler.render(<App />)`.

### 4. Tell the Worker which app it trusts

```bash
cd ../api
wrangler secret put FONDOF_FORGE_APP_ID   # paste the same app id
wrangler deploy
```

Until this is set, `/api/atlassian/compose` fails closed with 401 — which is the
correct behavior, not a bug.

## Judge / fixture path

1. Seed three Confluence pages: a deployment or incident lesson, a testing
   standard, and an architecture decision. Different pages must produce
   materially different skills.
2. Create a Jira issue describing real work in a public sample repository.
3. On a fresh issue, if the panel is not already shown, click **View app
   actions** (or **Add app**) → **fondof** once to add it. Paste the source page
   URL, type the target repo as `owner/name`, click **Forge skill**.
4. Click **Publish to Confluence + link issue** — a skill page appears in the
   source page's space (or the configured `SKILL_SPACE_KEY`) and the issue gets a
   comment linking it.
5. Apply the skill, then record an operator-reported outcome receipt in the panel:
   what changed, optionally an https PR/commit/CI evidence link, and a one-line
   proof/check. The structured receipt is commented on the issue and stored
   against it; it is explicit that this is not an automatically verified
   code-impact score.

## What the tests cover

Pure logic only — no Atlassian calls are faked.

- `packages/atlassian-forge/src/lib/confluence.test.ts` — page-id extraction from
  the URL shapes people actually paste, storage-format flattening (CDATA code,
  macro parameters, entities, references).
- `packages/atlassian-forge/src/lib/markdown.test.ts` — markdown → Confluence
  storage and Jira ADF, including escaping and refusal to emit `javascript:`
  links from model output.
- `packages/atlassian-forge/src/lib/action-results.test.ts` — Rovo response contract fields (`forgeSkillResult`, `publishSkillResult`, `recordOutcomeResult`) and recent Confluence page mapping, including root `_links.base` and canonical `/pages/<id>` fallback.
- `packages/atlassian-forge/src/lib/actions-args.test.ts` — Rovo action argument
  resolution: input vs context precedence, issue keys extracted from browse
  URLs, the page the user is viewing, refusal to invent ids, and bounded
  markdown returned to an LLM.
- `packages/atlassian-forge/src/lib/flow.test.ts` — publish destination
  fallback: configured space wins, missing configured space publishes beside the
  source page, fresh-site fallback skips personal spaces first, and an invalid
  parent page retries at the space root.
- `packages/atlassian-forge/src/lib/outcome.test.ts` — evidence URL validation,
  proof bounds, and ADF receipts with optional evidence/proof plus the honest
  operator-recorded label.
- `packages/atlassian-forge/src/lib/skill-page.test.ts` — the adoption template:
  valid skill-name derivation (including non-Latin fallback), deterministic
  frontmatter, stripping the generator preamble so no duplicate frontmatter is
  adopted, CDATA safety when the text contains `]]>`, and refusing
  `javascript:` links in the rendered body. Also covers `panelPayload`
  returning canonical `portableMarkdown` with the artifact.
- `packages/atlassian-forge/src/lib/panel-view.test.ts` — panel state helpers:
  three-step progression, source/receipt prefill values, and visible notices.
- `packages/api/src/lib/atlassian-fit.test.ts` — FIT verification against a
  locally generated key set: wrong audience, wrong issuer, wrong app id,
  tampering, missing installation id, Isolated Cloud, and missing config.

```bash
pnpm --filter @fondof/atlassian-forge typecheck
pnpm --filter @fondof/api typecheck
pnpm vitest run packages/api/src/lib/atlassian-fit.test.ts packages/atlassian-forge/src/lib
```

## Known limits

- **Judge install path is live on two sites.** Distribution is "Sharing with
  anyone", the install link is in the Devpost entry, and Jira + Confluence
  install was verified through it on both `one-atlas-z5t5j` and
  `papasworkspace-25857694`; the clean-site panel loop completed on KAN-2, with
  v3.9.0 fresh-issue checks on KAN-3/KAN-4 (validation, picker, unreadable-page
  404, invalid evidence, forge/publish/handoff/receipt). A fresh issue needs
  **View app actions** / **Add app** → **fondof** once before the panel appears.
- **All three Rovo actions are live.** On CLSD-8 the installed `fondof skill
  builder` agent forged *Bug Reporting for Fondof*, published it to ENGS page
  4784130, linked the issue, and recorded the outcome. Re-verified on fresh
  issue CLSD-10 on 22 Dec 2026 with the v3.9.0 response builders: forge
  returned the artifact-first summary with collapsible preview, publish
  returned the skill page + install path + starter prompt, and record-outcome
  posted the labeled receipt comment. Agent invocation still requires explicit
  issue scoping when the chat starts from a list view, and approval cards must
  show the intended issue key before confirming. An action call with a
  conflicting explicit `issueKey` fails closed with `Issue mismatch` (covered by
  `actions-args.test.ts`).
- **Outcome receipts are operator-recorded and now evidence-backed.** The panel
  and `record-outcome` accept an optional https evidence URL and proof line; the
  Jira receipt shows both with an explicit operator-recorded / not-automatic-impact
  label. Worked example CLSD-9 → merged PR #1 has a real red→green test proof,
  but this is one manual worked example, not automated causal scoring.
- **Forge Remote is rate-limited per installation.** The Worker verifies the FIT
  before counting, then allows 120 requests/hour per installation rather than
  sharing a client-IP bucket across Atlassian egress IPs.
- **A Forge function call has a 25s remote timeout.** The first forge attempt can
  occasionally hit the Worker's LLM latency and return a timeout message; a
  retry succeeded in ~5s and published normally.
- **Isolated Cloud is unsupported.** FITs carrying `icLabel` are rejected rather
  than verified against the commercial key set.
- **Short Confluence links** (`/wiki/x/AbCdEf`) cannot be resolved without an API
  call, so the panel asks for the full page URL instead of guessing.
- **One artifact per issue.** Re-forging overwrites the stored skill; a
  published page is never rewritten, so create a new issue to compare skills.
- **Markdown renders as plain text** in the panel. The real artifact is the
  Confluence page, where headings, lists, and code are preserved.
- **`rovo:mcp` is Preview.** Tools work with custom Rovo Studio agents; external
  MCP clients additionally need an admin to enable exposure for this app.
- **`forge lint` needs a registered app.** It resolves the app id over the
  network, so it cannot check the placeholder manifest. Use
  `pnpm --filter @fondof/atlassian-forge lint:manifest` for the offline schema
  check, and `forge lint` after registering; the offline package rejects the
  committed `app.rovo` block even though CLI 16.2.0 accepts it.
- **`app.rovo` is committed.** CLI 16.2.0 accepts the block (`tag: fondof`), and
  lint/deploy pass with it, so the app remains valid for the 2027-01-05 Rovo
  requirement.
- **The bundled skill is static; forged artifacts are not modules.**
  `skills/fondof-confluence-skill` ships with the app. Skills forged at runtime
  are tenant-specific Confluence pages, so the two surfaces are deliberately
  separate and nothing here registers a generated artifact.
- **`rovo:skill` is Preview.** No skill-to-skill dependencies and no executable
  scripts in a skill directory, both platform limits. Skill names are capped at
  55 characters because the app tag is prefixed at runtime.
- **The template is page-shaped, not a Confluence blueprint.** Publishing writes
  a normal page laid out for adoption (metadata table, one copyable `SKILL.md`
  block, adoption steps, then the body). It does not install a global page
  template, which would need site-admin blueprint work.
- **Skill names are derived from the title.** Two artifacts with the same title
  in one space produce the same skill name, so an adopting directory may need
  renaming. The page's table shows the exact name to use.
