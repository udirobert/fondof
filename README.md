# fondof

**From what you learn to what your agent does.**

fondof turns what developers learn — or need — into **agent skills fitted to their codebase**. Extract the useful thinking, forge it for a real repository, hand it to Cursor / Claude / Kiro, and see whether it helped.

| | |
|---|---|
| **Live app** | [https://fondof.netlify.app](https://fondof.netlify.app) |
| **API** | [https://fondof-api.trustfall.workers.dev](https://fondof-api.trustfall.workers.dev) |
| **Public repo** | [https://github.com/udirobert/fondof](https://github.com/udirobert/fondof) |
| **License** | MIT |

## Codegeist 2026 adaptation

fondof is an active dual-track candidate for Codegeist 2026 alongside Ostryn. The
Forge/Atlassian adaptation plan, Rovo-skill boundary, parallel-build schedule,
decision gates, fixture plan, and submission checklist live in
[`docs/codegeist-2026.md`](docs/codegeist-2026.md).

The Forge app itself is in [`packages/atlassian-forge/`](packages/atlassian-forge):
a guided Jira issue panel that turns a Confluence page into a repository-fitted
skill, writes it back to a Confluence skill library, links it on the issue, and
records the outcome as an operator-recorded receipt with optional evidence link
and proof line. It is deployed to **production and development (v3.9.0)** at
`ari:cloud:ecosystem::app/ec8e7120-b470-4d9a-9661-f2bcda23ec4c`, installed on the
demo site and a clean judge site, and verified end-to-end on 2026-12-21–22
(forge → publish → evidence-backed outcome receipt on both, the live Rovo loop
on CLSD-8 and updated actions on CLSD-10, a worked application on CLSD-9 →
merged PR #1 with a real red→green test proof, an external Claude Code run that
loaded the forged `SKILL.md`, and fresh clean-site runs on KAN-3/KAN-4;
fresh issues need **View app actions** / **Add app** → **fondof** once to add
the panel). v3.4.0 hardens Rovo issue anchoring so actions resolve the invoking
issue and reject a conflicting `issueKey` with `Issue mismatch`; v3.6.0 added
the portable-skill panel pass (canonical `SKILL.md` preview/copy, prefilled
edits, and a structured receipt card); v3.7.0 streamlines the panel with a
single step rail, inline URL/repo validation, a recent-page picker, an
**Apply in your agent** handoff with starter prompt, descriptive evidence
labels, and matching artifact-first Rovo/MCP responses; v3.8–v3.9 wrap the long
starter prompt instead of clipping it, fix the recent-page picker using the
list response's root `_links.base` with a canonical `/pages/<id>` fallback, and
add contract tests for the Rovo response fields and recent-page mapping.
Screenshots
including `15-worked-pr-receipt.png`, `16-external-agent-proof.png`,
`17-portable-skill-preview.png`, and `18-prefilled-receipt-edit.png` are in
[`docs/codegeist-assets/`](docs/codegeist-assets).
Demo video (2:29 combined film: original 95s film + v3.3 worked/external-agent
proof): https://youtu.be/sTz__BzpdgM. Setup, design notes, and honest limits are
in [`docs/forge-app.md`](docs/forge-app.md); external-agent method is in
[`docs/external-agent-proof.md`](docs/external-agent-proof.md).

## Try it now

Open [https://fondof.netlify.app](https://fondof.netlify.app). No install needed.

### WebMCP agent path (ChatGPT in-app browser)

When you open fondof in an agentic browser, the page exposes three WebMCP tools:

- **`search_skills`** — find existing public skills by topic.
- **`get_skill`** — read a public skill by hash.
- **`compose_skill`** — turn a need or URL into a repo-specific skill.

Try this in ChatGPT's in-app browser:

> "Search fondof for skills about React performance, then compose a new skill from https://nextjs.org/blog/next-16-3 for udirobert/fondof."

Or test in Google Chrome 149+ with `chrome://flags/#enable-webmcp-testing` enabled, plus the [Model Context Tool Inspector](https://chromewebstore.google.com/detail/model-context-tool-inspec/gbpdfapgefenggkahomfgkhfehlcenpd).

### Web UI path

1. **Extract** — paste a source URL or type a need.
2. **Forge** — pick shards and choose a target repo.
3. **Use** — copy the fitted skill into Cursor / Claude / Kiro.
4. **Share** — optionally publish the skill and attach an outcome.

Anonymous users get 10 free forges per month. Sign in to unlock unlimited forges after sharing a public skill.

## What it does

```text
Need or source → Extract → Fit / Forge → Copy / Use → Outcome → Share / Attribute → optional SkillPool proof
```

1. **Extract** — paste a source URL or state a need; fondof finds discrete, forge-worthy ideas.
2. **Fit / Forge** — connect those ideas to a target repository's stack and conventions.
3. **Hand off** — copy the skill into an agent and apply it to real work.
4. **Attribute** — credit the source, attach outcomes, and optionally add SkillPool proof.

## Project structure

```text
packages/
├── web/          Next.js UI — extract, forge, SkillPool desk, /s/[hash], /pool
├── api/          Cloudflare Worker — ingest, compose, forge, publish, skills, auth
├── core/         Shared pipelines for CLI and API
├── cli/          Commander.js terminal client (secondary)
├── contracts/    Foundry — SkillPool on Monad testnet
└── shared/       Shared TypeScript types
```

## Tech stack

- **TypeScript** monorepo (pnpm workspaces)
- **Next.js** + Framer Motion (Netlify)
- **Cloudflare Workers** (Hono)
- **Cloudflare Workers AI** for LLM + embeddings
- **Exa** for semantic skill search
- **Firecrawl / Readability** for article extraction
- **Monad** testnet for SkillPool
- **Foundry** for Solidity

## Documentation

- [Codegeist 2026 adaptation plan](docs/codegeist-2026.md)
- [WebMCP submission & testing](docs/webmcp-submission.md)
- [Demo video script](docs/demo-video.md)
- [Architecture, auth & security](docs/architecture.md)
- [Kiro build story, positioning, deployment & CLI](docs/project-guide.md)
- [Full Kiro specs & steering](.kiro/specs/fondof)

## Local development

```bash
git clone https://github.com/udirobert/fondof.git
cd fondof
pnpm install
pnpm typecheck        # all packages
pnpm test             # vitest
pnpm build            # web + api + core + cli

# Contracts (requires Foundry):
cd packages/contracts && forge build && forge test
```

See [`.env.example`](.env.example) for required variables and [`docs/project-guide.md`](docs/project-guide.md) for full deployment instructions.

## License

MIT
