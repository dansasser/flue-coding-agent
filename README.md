# flue-coding-agent

A coding agent built on the **Flue framework** (withastro/flue) — the open TypeScript
agent framework from the creators of Astro.

## Status

**Stage 3 — repo-level jobs: built and acceptance-tested (2026-12-10).** The
agent works in real repositories: check commands are **auto-discovered**
(package.json → Makefile → CI workflows → runner configs, cached per workspace
with manifest-hash invalidation); a **repo-conventions brief** is assembled from
the repo's own artifacts and recorded as evidence; **git discipline** is
enforced at the completion gate (work happens on `agent/<task-slug>` branches,
the default branch is never committed to, nothing is pushed without operator
instruction); and repo jobs run under **larger budgets** (profile auto-detected
from `.git` + package manifest, or `CODE_AGENT_PROFILE=repo`). Gate run: a
4-node job on a fresh minimatch clone added 7 convention-clean tests (449 →
456, independently re-verified), committed on an agent branch, main untouched.
Evidence: `doc/acceptance-evidence.md` (A12–A15 + regression). Amendment 4
approved by Dan Sasser 2026-12-10; governed by the stage-3 lifecycle run
(`.development-graph-stage3/`).

**Milestone 2 — task graph: built and acceptance-tested (2026-12-09).** The
agent plans goals as an evidence-gated task DAG (`update_plan`), works ready
nodes, and completes only with every node verified + green checks. Session
continuation, process-kill recovery, honest blocked reports, and structured
briefings (for future orchestration) all verified. Evidence:
`doc/acceptance-evidence.md` (A1–A11). Spec amendment approved by Dan
Sasser 2026-12-09 (governed cycle recorded in the lifecycle graph).

Four-stage plan: walking skeleton ✓ → task graph ✓ → repo-level jobs ✓ →
fleet/orchestration (out of scope, owner design).

**Milestone 1 — walking skeleton: working (2026-12-09).** The agent ran a real
task end-to-end against the practice fixture: investigated, fixed the bug,
rechecked via `run_checks` (red → green), declared completion with evidence,
and terminated. Specification approved by Dan Sasser 2026-12-09 (lifecycle
graph: all spec nodes verified, approval gate recorded).

Owner amendments recorded 2026-12-09 (post-approval):
- **Web search**: agent gets a `web_search` tool — originally specified via the
  local coordinator, **superseded 2026-12-10 (amendment 3)**: the agent runs
  its own direct DuckDuckGo search (standalone, no LAN dependency).
- **Public repo**: this repo is public — no keys or secrets in the repo or git
  history, ever; credentials via environment only.
- **README**: keep this README maintained.

### Try it

```sh
# 1. Configure: copy .env.example to .env and fill in your keys (never commit .env)
#    Required: GOROMBO_CONNECT_API_KEY, CODE_AGENT_HTTP_TOKEN (any long random
#    string — it is the HTTP surface's operator auth token).
# 2. Point the agent at a target repo (CODE_AGENT_WORKSPACE in .env), e.g.:
#      copy the fixtures/practice-repo folder somewhere, or set the var to it
# 3. Run a task from the CLI (conversation state persists in data/flue.db):
node_modules\.bin\flue run src/agents/coding-agent.ts --id my-task-1 -m "The tests are failing; the tests are correct — fix the implementation."
```

### Drive it over HTTP

The HTTP surface requires operator auth (D5): every request must carry
`Authorization: Bearer <CODE_AGENT_HTTP_TOKEN>`. Without a token configured the
server fails closed (503); wrong/missing tokens get 401.

```sh
npm run dev   # vite dev server (loads .env)

curl -X POST http://localhost:5173/agents/coding/my-task-1 \
  -H 'content-type: application/json' \
  -H "Authorization: Bearer $CODE_AGENT_HTTP_TOKEN" \
  -d '{"kind":"user","body":"Fix the failing test in this repo."}'
```

The loop is bounded three ways: an iteration cap (`CODE_AGENT_MAX_ITERATIONS`;
defaults 12 task-profile / 24 repo-profile), a no-progress detector (identical
check results three times → escalate), and the framework's own
32-continuation-cycle ceiling. Completion requires green `run_checks` **and** a
fully verified task graph — and for repo jobs, git discipline (agent-branch
commits, default branch untouched), enforced at `mark_task_complete`. The agent
can also report an honest blocker instead of looping.

### What exists

- `src/agents/coding-agent.ts` — the agent: Gorombo Connect `qwen4-35b-a3b-512k`
  custom provider, `local()` sandbox scoped to the workspace and wrapped in a
  first-party **workspace-confinement guard** (`src/shared/guarded-sandbox.ts` —
  file tools cannot read/write outside the workspace; enforced at the sandbox fs
  layer, not just by prompt), sqlite sessions, goal-loop enforcement via
  `useAgentFinish`, budget profiles (task/repo)
- `src/tools/` — `run_checks` (deterministic recheck with **auto-discovery** +
  per-workspace cache), `mark_task_complete` / `report_blocked` (completion
  gate + honest exit; the gate enforces git discipline on repo jobs),
  `web_search` (direct DuckDuckGo, self-contained), `update_plan`
  (task-graph editor), `git_snapshot` (read-only git state),
  `assemble_conventions_brief` (repo conventions from its own artifacts)
- `src/tools/check-discovery.ts` — pure discovery module (package.json →
  Makefile → CI workflows → runner configs), unit-tested
- `src/skills/task-completion/` — the verified-completion checklist skill
- `fixtures/practice-repo/` — a tiny repo with a deliberately failing test
  suite, for exercising the loop
- `doc/` — research notes, approved specs, decision records (D1–D5)
- `development-graph.json` / `.md`, `.development-graph/` (milestone 1–2 run,
  closed), `.development-graph-stage3/` (stage-3 run),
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
