# fondof Forge app (Codegeist 2026)

The Atlassian surface for fondof: a Jira issue panel that turns a Confluence page
into a repository-fitted agent skill, writes it back into a Confluence skill
library as an adoption-ready template page, links it on the issue, and records
what applying it changed. The same
flow is exposed as three Rovo actions — available to Rovo agents and as MCP
tools — so an agent can run it without opening the panel.

**State:** registered and deployed to **production and development** (v3.0.0)
— `ari:cloud:ecosystem::app/ec8e7120-b470-4d9a-9661-f2bcda23ec4c`, `forge lint`
clean — and installed in Jira + Confluence on `one-atlas-z5t5j.atlassian.net`.
Distribution is set to "Sharing with anyone" for the judge install link.

Verified end-to-end on 2026-12-21 on CLSD-6:

1. **Forge skill** read ENGS page 2523148 and returned a repo-fitted skill
   (`013df6c2040b`, fitted to `udirobert/fondof`) through the FIT-verified
   Worker route (version 35aa6981, `status: ok`).
2. **Publish to Confluence** created ENGS page 4194306 ("Skill — Clear Bug
   Reporting with fondof") and commented the link on the issue.
3. **Record outcome** added the outcome comment on the issue and stored it in
   Forge storage.

A second live run on the same issue used *Dashloop Synchronization Architecture* (ENGS 2523162) and produced a materially different skill — *Real-Time Synchronization with WebSockets and CRDTs* (`67da15b7f469`) — published as ENGS page 4227074 with its own recorded outcome. A third live run on 21 Dec 2026, shown in the narrated judge film, used *e-Trace Bug Reporting Process* (ENGS 2523156) and produced *Reproducible Bug Reporting for Fondof* (`0858a6c59e19`), published as ENGS page 4259842 with its outcome recorded. Three different source pages produced three distinct fitted skills.

Screenshots of all three live runs are in [`codegeist-assets/`](codegeist-assets/), and the 95-second narrated judge film is at https://youtu.be/Nfxx7p2YvE4 (also saved as `codegeist-assets/fondof-codegeist-demo.mp4`).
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
                      outcome recorded on the issue
```

## Deliberate design choices

| Choice | Why |
|---|---|
| Page **text** is sent to the Worker, not a page URL | The Worker never needs Confluence credentials, keeps its existing SSRF-guarded fetch untouched, and private wiki content never enters a public URL-fetch path. |
| `POST /api/atlassian/compose` verifies the Forge Invocation Token | Trust comes from Atlassian's JWKS plus `FONDOF_FORGE_APP_ID`, not from a shared secret in the bundle. Without the env var the route rejects everything. |
| Remote declared `operations: [compute, storage]`, `inScopeEUD: false` | Page text is processed, not stored, remotely — so the app stays eligible for data-residency PINNED status. `storage` is listed only because the residency block is a storage declaration; `forge deploy` rejects it otherwise. |
| Generated skills stay private | No public skill-pool record is written. The artifact is a tenant Confluence page plus Forge storage. |
| No dynamic `rovo:skill` claim | A generated skill cannot become a bundled `rovo:skill` at runtime. The honest story is a **static** bundled `rovo:skill` plus `rovo:agent` over the actions, with runtime artifacts remaining copyable Confluence pages. |
| Jira required, Confluence optional | One install link. Bitbucket context arrives through the remote service's GitHub detection, not workspace scopes in this manifest. |

## Rovo actions and MCP tools

Three `action` modules call the same functions as the panel (`src/index.ts`
exports both the resolver handler and the action handlers; the logic itself is
in `src/lib/flow.ts`, so there is one implementation, not two):

| Action | Verb | Does |
|---|---|---|
| `forge-skill` | CREATE | Reads a Confluence page, fits a skill to a repo, stores it, returns the skill text. |
| `publish-skill` | CREATE | Writes the stored skill into the Confluence skill library and comments the link on the issue. |
| `record-outcome` | UPDATE | Comments what applying the skill actually changed. |

The `rovo:mcp` module lists those three action keys under `tools`, which makes
them available to custom agents in Rovo Studio and — once an admin enables
external exposure for this app — to MCP clients such as Claude or Cursor at
`https://mcp.atlassian.com/forge/<appId>`.

`app.rovo` metadata is **staged but commented out**. Atlassian requires it for
`rovo:mcp` apps from 2027-01-05, but the schema shipped with `@forge/cli` 16.1.0
(`@forge/manifest` 13.10.0 — the version the CLI pins and deploy validates with)
rejects it as an additional property today, so committing it would block the
deploy this week. Uncomment the block once `pnpm lint:manifest` accepts it; the
tag (≤ 8 chars) is what prefixes skill names.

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

### 2. Configure where skills land

```bash
npx @forge/cli variables set SKILL_SPACE_KEY ENG              # Confluence space key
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
here (v3.0.0). Scope changes require `--approve MAJOR_VERSION_RULE` on deploy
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
3. Open the issue → **fondof** panel → paste the source page URL, type the
   target repo as `owner/name`, click **Forge skill**.
4. Click **Publish to Confluence + link issue** — a skill page appears in the
   configured space and the issue gets a comment linking it.
5. Apply the skill, then record what changed in the panel. The outcome is
   commented on the issue and stored against it.

## What the tests cover

Pure logic only — no Atlassian calls are faked.

- `packages/atlassian-forge/src/lib/confluence.test.ts` — page-id extraction from
  the URL shapes people actually paste, storage-format flattening (CDATA code,
  macro parameters, entities, references).
- `packages/atlassian-forge/src/lib/markdown.test.ts` — markdown → Confluence
  storage and Jira ADF, including escaping and refusal to emit `javascript:`
  links from model output.
- `packages/atlassian-forge/src/lib/actions-args.test.ts` — Rovo action argument
  resolution: input vs context precedence, issue keys extracted from browse
  URLs, the page the user is viewing, refusal to invent ids, and bounded
  markdown returned to an LLM.
- `packages/atlassian-forge/src/lib/skill-page.test.ts` — the adoption template:
  valid skill-name derivation (including non-Latin fallback), deterministic
  frontmatter, stripping the generator preamble so no duplicate frontmatter is
  adopted, CDATA safety when the text contains `]]>`, and refusing
  `javascript:` links in the rendered body.
- `packages/api/src/lib/atlassian-fit.test.ts` — FIT verification against a
  locally generated key set: wrong audience, wrong issuer, wrong app id,
  tampering, missing installation id, Isolated Cloud, and missing config.

```bash
pnpm --filter @fondof/atlassian-forge typecheck
pnpm --filter @fondof/api typecheck
pnpm vitest run packages/api/src/lib/atlassian-fit.test.ts packages/atlassian-forge/src/lib
```

## Known limits

- **Judge install path is live.** Distribution is "Sharing with anyone", the
  install link is in the Devpost entry, and Jira + Confluence install was
  verified through it on `one-atlas-z5t5j`; a second clean-site install remains
  the last optional check.
- **Rovo actions are unit-tested at the argument layer, not invoked end-to-end by
  a real Rovo agent.** The panel path is the one proven live above.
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
- **The Rovo actions are unit-tested at the argument layer, not end-to-end.**
  Nothing here has been invoked by a real Rovo agent, because that needs a
  registered and installed app. Treat action callability as unproven until the
  demo records it.
- **`rovo:mcp` is Preview.** Tools work with custom Rovo Studio agents; external
  MCP clients additionally need an admin to enable exposure for this app.
- **`forge lint` needs a registered app.** It resolves the app id over the
  network, so it cannot check the placeholder manifest. Use
  `pnpm --filter @fondof/atlassian-forge lint:manifest` — the same Atlassian
  validators, offline — before registering, and `forge lint` after.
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
