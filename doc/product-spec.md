# Product Spec — Flue Coding Agent

Status: **approved 2026-12-09; amended twice 2026-12-09** (amendment 1: web
search + public-repo hygiene; amendment 2: task graph + session continuation).
Material decisions D1–D5 resolved (2026-12-09, records in `doc/decisions/`).
Facts are classified as `supplied` (Dan / project owner), `observed` (verified
against sources), `inferred` (recommendation), or `unresolved` (decision needed).

## Problem

Solo-operator development work (Gorombo and side projects) spans many repos, droplets,
and scripts. A trustworthy coding agent that can take a task, work it to completion
in a real repository — looping, rechecking itself, and reporting honestly — would
multiply the operator's throughput.

## Actors

- **Operator (Dan)** — sends tasks/goals, reviews results, approves the spec and any
  destructive actions. (`supplied`)
- **Agent crew** — this agent, Ollie (phone agent), Codex. The coding agent is a new
  crew member built on Flue. (`supplied`)

## Intended outcome (resolved — D1)

A coding agent with **real-good loops** that handles tasks end to end:

1. Dan sends a **goal/task**; the agent works it autonomously.
2. It **loops**: act → recheck (run the project's checks) → correct → recheck again.
3. It continues **until done** — with completion backed by evidence (passing checks),
   not by the model's say-so.
4. It **never gets stuck in an eternal loop**: bounded iteration budget, stuck
   detection, and escalation to the operator with a clear report. (`supplied`:
   "yet not get stuck in an eternal loop")
5. **Staging path** (`supplied`): begin with individual tasks; grow to full repo
   jobs (multi-file, multi-step work). Staging design is ours to propose.

## Scope — v0.1 (resolved)

- Task-level goal completion in a single repository workspace (D1).
- Model: Gorombo Connect `qwen4-35b-a3b-512k` via custom OpenAI-compatible provider
  (D2 — endpoint, streaming, and tool calling verified 2026-12-09).
- Node.js target (D3), `local()` sandbox scoped to a workspace cwd (D4).
- CLI + HTTP interfaces; sqlite-backed session management (D5).
- Full repo jobs are the staged end state, not v0.1 acceptance.

## Non-goals

- Not a replacement for human code review — operator approval gates stay.
- No untrusted/multi-tenant execution: `local()` is not an isolation boundary
  (observed, Flue docs) — trusted host/container/droplet only.
- No Gorombo customer-data workloads until the security posture is decided.
- No channel integrations (Slack/GitHub/Teams) in v0.1 (D5).
- No pricing/packaging surface (internal tool first).

## Requirements

| ID | Requirement | Status |
|---|---|---|
| R1 | Agent accepts a goal/task bound to a session (conversation) id | resolved shape (D5) |
| R2 | Agent has a scoped filesystem+shell workspace in a target repo | resolved shape (D4) |
| R3 | Agent runs project checks after edits; failures verbose, success silent | proposed |
| R4 | Goal loop: act → recheck → correct until completion evidence or budget exhaustion | proposed (D1 core) |
| R5 | Bounded loop: iteration cap + stuck detection + escalation, never eternal | proposed (D1 hard requirement) |
| R6 | Accepted tasks settle to completed/failed/aborted across restarts | proposed (Flue-provided) |
| R7 | Destructive actions (push, delete, deploy) require operator approval | proposed |
| R8 | Session transcript + evidence inspectable after the fact (sqlite) | proposed (D5) |
| R9 | Web search tool for public facts — **self-contained DuckDuckGo search inside the agent** (owner correction 2026-12-10: not via the local agent coordinator; the coding agent is standalone) | added by owner 2026-12-09; corrected 2026-12-10 |
| R10 | **Task graph**: the agent decomposes a goal into a task DAG (nodes with status, dependencies, evidence, attempt counts); it works only ready nodes; a node is done only with evidence; completion requires all nodes verified | amendment 2, owner 2026-12-09 |
| R11 | **Session continuation**: a session (conversation id) can be continued across submissions; task graph, budgets, and evidence persist and resume coherently | amendment 2, owner 2026-12-09 |
| R12 | **Dispatch-target readiness**: the agent accepts a structured briefing (`initialData`: goal, workspace) so a higher-level orchestrator can dispatch it as a full agent; prose messages remain the fallback | amendment 2, owner 2026-12-09 |
| R13 | **Check auto-discovery**: the agent discovers a repo's check command itself (package.json scripts → Makefile → CI workflow → known runners), runs it via `run_checks`, and caches it per workspace; no manual check configuration | amendment 4, stage 3 |
| R14 | **Repo-conventions brief**: at session start the agent assembles a conventions brief from the repo's own artifacts (CONTRIBUTING, README, lint/format configs, tsconfig, agent-instruction files) and follows it as guidance; recorded as evidence | amendment 4, stage 3 |
| R15 | **Repo-level budgets**: repo jobs run under larger caps than task-level jobs (auto-detected or explicit profile); env overrides preserved | amendment 4, stage 3 |
| R16 | **Git discipline**: repo work happens on an agent branch (`agent/<task-slug>`); the default branch is never committed to or merged by the agent; no push without explicit operator instruction; branch + commits are completion evidence | amendment 4; confirmed at stage entry 2026-12-10 |

## Staging plan (proposed — resolves Q5)

Stage gates, each with its acceptance evidence:

1. **Stage 1 — walking skeleton** (DONE 2026-12-09): flat goal loop, single
   task, CLI + HTTP. Gate passed: practice-repo task completed end-to-end with
   green checks and an evidenced completion declaration.
2. **Stage 2 — task graph** (this amendment): task-level jobs as 1–5 node DAGs,
   evidence-gated nodes, session continuation, structured briefing. Gate: A1,
   A2, A7–A11 pass.
3. **Stage 3 — repo-level jobs** (ENTERED 2026-12-10, amendment 4): real small
   repos; repo-conventions skill; check auto-discovery; larger budgets; git
   audit discipline (CONFIRMED at stage entry 2026-12-10: the agent commits on
   a working branch and leaves the merge to the operator). Gate target:
   minimatch v11 (selected + verified green on the operator's machine
   2026-12-10). Gate: stage-2 scenarios (A1–A11) still pass plus one
   real-repo multi-node job with full evidence (A12–A15). Governed by a new
   lifecycle run (`.development-graph-stage3/`); the completed milestone 1–2
   run (`.development-graph/`, run_version 54) is preserved.
4. **Stage 4 — fleet** (OUT OF SCOPE, later): multi-agent orchestration and
   shared state. Owner design, deliberately not built here (owner 2026-12-09:
   "focus on building this coding agent ... we'll decide later how they all
   orchestrate together").

## Owner amendments (2026-12-09, post-approval)

- **Web search**: the agent must have web search tools — Dan's DuckDuckGo tool
  (Gorombo Local Agent coordinator). (`supplied`)
- **Public repo**: this repository will be public — no keys or secrets in the repo
  or its history; credentials via environment only. (`supplied`)
- **README**: keep a maintained README. (`supplied`)

### Amendment 2 (2026-12-09, same day)

- **Task graph**: "make sure the coding agent understands to use graph" — the
  agent adopts graph discipline internally (nodes, dependencies, evidence
  gates, bounded repair), as a lightweight per-instance JSON DAG in Flue
  persistent state; Flue's durable record log is the built-in ledger.
  (`supplied` + design discussed in chat)
- **Sessions**: one conversation per task, but sessions may need to be
  continued; continuation must preserve state. (`supplied`)
- **Orchestration is out of scope here**: this agent will later sit under an
  orchestrating agent; shared state across agents is the owner's design and
  not built here. The agent only needs to be a clean dispatch target (R12).
  (`supplied`)

### Amendment 3 (2026-12-10, owner correction)

- **Web search is standalone**: the coding agent gets its own direct
  DuckDuckGo search — it must NOT be wired through the local agent
  coordinator. "It shouldn't be wired through the coordinator... the coding
  agent can get web search too." The coordinator/fleet integrations are a
  later stage. (`supplied`)
- **Delivery decisions** (2026-12-10): A4 accepted as vacuously satisfied for
  v0.1 (no destructive tools exist; any future destructive surface ships with
  its approval gate at stage 3). Stage-3 git discipline confirmed: the agent
  commits on a working branch, the operator merges. (`supplied`)

### Amendment 4 (2026-12-10, stage-3 entry)

- **Stage 3 gate target — minimatch** (isaacs/minimatch v11.0.12, MIT):
  selected and verified green on the operator's machine 2026-12-10 —
  `npm install` (52 packages, 8s) + `npm test` (tshy build + `ubq` runner) →
  **449 tests pass, exit 0** on Node 26.5/Windows. Rejected candidates:
  `dotenv` (now a polyglot monorepo — too big), `nanoid` v6 (test chain uses
  `rm -rf`, breaks on Windows cmd), `chalk` (fine, but thinner conventions
  surface than minimatch's TS + lint/format/snapshot stack). Rationale: right
  size for the budgets (~5.8k LOC src+test, 4 TS source files), real
  conventions to discover (prettier, oxlint, tsconfig, typedoc, ubq snapshots,
  GitHub CI, a `.claude` directory), cross-platform green. (`supplied` —
  owner delegated the pick: "Idk which one. I guess pick one")
- **Check auto-discovery (R13)**: the agent discovers the repo's check command
  instead of manual configuration. Precedence: `package.json` `scripts.test`
  → Makefile `test` target → CI workflow test steps (`.github/workflows/*`) →
  known runner configs (jest/vitest/mocha/tap/ubq). First confident match
  wins; the discovered command is cached per workspace in persistent state;
  nothing found → the existing honest no-checks path (`report_blocked` with
  unblock instructions). (`design — recommendation for owner review`)
- **Repo-conventions brief (R14)**: at session start the agent assembles a
  conventions brief from the repo's own artifacts — CONTRIBUTING.md, README,
  AGENTS.md/`.claude` instruction files, lint/format configs, tsconfig, recent
  commit-message style — and follows it as guidance; the repo's own docs win
  over generic defaults on conflict. The brief is recorded as evidence.
  (`design — recommendation for owner review`)
- **Repo-level budgets (R15)**: repo jobs run under larger caps — recommended
  defaults: maxIterations 24, maxSearches 5, nodeAttemptCap 6 (env overrides
  preserved as today). Profile selection: auto-detect (workspace root has
  `.git` + a package manifest → repo profile) or explicit
  `CODE_AGENT_PROFILE=repo`. (`design — numbers are a recommendation for
  owner review`)
- **Git discipline (R16, confirmed at stage entry)**: the agent works on a
  branch `agent/<task-slug>` cut from the default branch; commits only on
  that branch; never commits to, force-pushes, or merges the default branch;
  no push at all without explicit operator instruction. Enforcement (shape is
  a recommendation for owner review): a read-only `git_snapshot` tool (current
  branch, dirty files, recent commits) + completion-gate enforcement —
  `mark_task_complete` refuses to settle a repo-profile job while the
  workspace sits on the default branch with uncommitted changes, or without an
  agent-branch commit recorded as evidence.
- **Stage 3 gate**: stage-2 scenarios (A1–A11) still pass, plus one real-repo
  multi-node job on minimatch with full evidence (A12–A15 in the acceptance
  spec). (`supplied` staging plan, elaborated)

## Evidence

- Decision records D1–D5: `doc/decisions/` (resolved 2026-12-09).
- Research: `doc/research/2026-12-09-flue-framework.md`,
  `doc/research/2026-12-09-coding-agent-best-practices.md`.
- Flue official docs (observed, 2026-12-09).
