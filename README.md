# flue-coding-agent

A coding agent built on the **Flue framework** (withastro/flue) — the open TypeScript
agent framework from the creators of Astro.

## Status

**Specification approved by Dan Sasser 2026-12-09** (lifecycle graph: all spec
nodes verified, approval gate recorded). Implementation node is ready.

Owner amendments recorded 2026-12-09 (post-approval):
- **Web search**: agent gets a `web_search` tool via Dan's DuckDuckGo tool
  (Gorombo Local Agent coordinator) — bounds + citation rules in the architecture spec.
- **Public repo**: this repo is public — no keys or secrets in the repo or git
  history, ever; credentials via environment only.
- **README**: keep this README maintained.

- Flue 2.3.1 installed (`@flue/runtime`, `@flue/cli`).
- `doc/research/` — research notes (Flue framework, coding-agent harness best practices)
- `doc/product-spec.md`, `doc/architecture-spec.md`, `doc/acceptance-spec.md`,
  `doc/constraints-and-risks.md`, `doc/open-questions.md` — first-pass specs
- `doc/decisions/` — D1–D5 material decisions (all open; block `implement`)
- `decisions.json` — decision catalog input for `specctl.py sync`
- `development-graph.json` / `.md` — canonical lifecycle graph (Graph Development
  skill; runtime via WSL Ubuntu 24.04)
- `specification-manifest.json` — spec/decision ↔ graph lineage
- `.development-graph/` — lifecycle transactions and managed-artifact state

## Local doc tooling

The Flue CLI bundles the full docs offline:

```sh
node_modules\.bin\flue docs                  # list pages
node_modules\.bin\flue docs read guide/tools # read one page
node_modules\.bin\flue docs search "durable execution"
node_modules\.bin\flue add                   # list blueprint guides (sandboxes, etc.)
```

## Key references

- Flue docs: https://flueframework.com/docs/guide/getting-started/
- Flue GitHub: https://github.com/withastro/flue
- Pi (the harness Flue builds on): https://pi.dev
- Ada — a production coding agent built on Flue 2.0: https://github.com/astropods/ada

## Repo layout (planned)

```
src/agents/       # Flue agent functions ('use agent')
src/tools/        # custom defineTool modules
src/skills/       # SKILL.md expertise packages
src/sandboxes/    # sandbox adapters (if remote)
doc/              # specs, research notes, decisions
```
