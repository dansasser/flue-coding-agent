# flue-coding-agent

A coding agent built on the **Flue framework** (withastro/flue) — the open TypeScript
agent framework from the creators of Astro.

## Status

**Milestone 2 spec amendment drafted (2026-12-09), pending owner approval:**
task graph (per-instance JSON DAG in persistent state, record log as ledger),
`update_plan` tool, graph-aware completion gate, session continuation, and
structured briefing (`initialData`) for future orchestration. Four-stage
staging plan proposed (walking skeleton ✓ → task graph → repo-level → fleet).

**Milestone 1 — walking skeleton: working (2026-12-09).** The agent ran a real
task end-to-end against the practice fixture: investigated, fixed the bug,
rechecked via `run_checks` (red → green), declared completion with evidence,
and terminated. Specification approved by Dan Sasser 2026-12-09 (lifecycle
graph: all spec nodes verified, approval gate recorded).

Owner amendments recorded 2026-12-09 (post-approval):
- **Web search**: agent gets a `web_search` tool via Dan's DuckDuckGo tool
  (Gorombo Local Agent coordinator) — bounds + citation rules in the architecture spec.
- **Public repo**: this repo is public — no keys or secrets in the repo or git
  history, ever; credentials via environment only.
- **README**: keep this README maintained.

### Try it

```sh
# 1. Configure: copy .env.example to .env and fill in your keys (never commit .env)
# 2. Point the agent at a target repo (CODE_AGENT_WORKSPACE in .env), e.g.:
#      copy the fixtures/practice-repo folder somewhere, or set the var to it
# 3. Run a task from the CLI (conversation state persists in data/flue.db):
node_modules\.bin\flue run src/agents/coding-agent.ts --id my-task-1 -m "The tests are failing; the tests are correct — fix the implementation."
```

The loop is bounded three ways: an iteration cap (`CODE_AGENT_MAX_ITERATIONS`,
default 12), a no-progress detector (identical check results three times →
escalate), and the framework's own 32-continuation-cycle ceiling. Completion
requires green `run_checks`; the agent can also report an honest blocker
instead of looping.

### What exists

- `src/agents/coding-agent.ts` — the agent: Gorombo Connect `qwen4-35b-a3b-512k`
  custom provider, `local()` sandbox scoped to the workspace, sqlite sessions,
  goal-loop enforcement via `useAgentFinish`
- `src/tools/` — `run_checks` (deterministic recheck), `mark_task_complete` /
  `report_blocked` (completion gate + honest exit), `web_search` (DuckDuckGo
  via the local coordinator)
- `src/skills/task-completion/` — the verified-completion checklist skill
- `fixtures/practice-repo/` — a tiny repo with a deliberately failing test
  suite, for exercising the loop
- `doc/` — research notes, approved specs, decision records (D1–D5)
- `development-graph.json` / `.md`, `.development-graph/`,
  `specification-manifest.json`, `decisions.json` — lifecycle tracking
  (Graph Development skill; runtime via WSL)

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

## Repo layout

```
src/agents/       # Flue agent functions ('use agent') — coding-agent.ts
src/tools/        # custom defineTool modules
src/skills/       # SKILL.md expertise packages
src/shared/       # config + durable-state types
src/app.ts        # HTTP entry (mounts the agent router)
src/db.ts         # sqlite conversation store
fixtures/         # practice repos for exercising the loop
doc/              # specs, research notes, decisions
```
