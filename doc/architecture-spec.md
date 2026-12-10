# Architecture Spec — Flue Coding Agent

Status: **approved 2026-12-09; amended twice 2026-12-09** (amendment 2 adds the
task graph, session continuation, and dispatch-target readiness). Material
decisions D1–D5 resolved (2026-12-09, `doc/decisions/`). Remaining ⚠ items are
implementation spikes, not open product decisions.

## System boundary

```
Operator / future orchestrator (CLI / HTTP + token auth)
        │
        ▼
┌─────────────────────────────────────────────┐
│ Flue runtime (Node target)                  │
│  ┌───────────────────────────────────────┐  │
│  │ CodingAgent ('use agent')             │  │
│  │  useModel('gorombo/qwen4-35b...')     │  │  D2 custom provider
│  │  useSandbox(local({cwd: workspace}))  │  │  D4
│  │  useTool(run_checks, update_plan,     │  │
│  │    mark_task_complete, report_blocked,│  │
│  │    web_search)                        │  │
│  │  useSkill(task-completion, ...)       │  │
│  │  usePersistentState(goal, taskGraph)  │  │  goal loop + DAG
│  └───────────────────────────────────────┘  │
│  submissions queue · durability · recovery  │
│  db: sqlite (D5; record log = graph ledger) │
└─────────────────────────────────────────────┘
        │
        ▼
Target repository workspace (scoped cwd, trusted host)
```

## Components

1. **Agent module** `src/agents/coding-agent.ts` — `'use agent'`; returns role
   instructions; composes hooks. Durable identity pinned via `agentName` static.
2. **Model provider** (D2, resolved): custom provider registration —
   `setProvider(createProvider({ id: 'gorombo', baseUrl:
   'https://connect.gorombo.com/qwen', api: openAICompletionsApi(), models: [...] }))`
   with model id `qwen4-35b-a3b-512k`. Verified 2026-12-09: non-streaming, SSE
   streaming, and tool calling all work on this route. Bearer credential from the
   local Connect key file via env/secret — never in repo or prompt. ⚠ Spike: set
   provider metadata (contextWindow 512K, reasoning flags) to match the deployment;
   note the `-test` alias the route echoes.
3. **Sandbox** (D4, resolved): `local({ cwd: <workspace dir> })` — real FS + shell,
   no isolation by design; deployment must be a trusted host/container/dedicated
   droplet. Workspace discovery injects the repo's AGENTS.md + listing at init.
   Model shell env stays allowlisted; credentials only via narrow tools.
4. **Goal loop** (D1 core — the heart of this agent), graph-aware per amendment 2:
   - Persistent state: `goal` (phase working/done/stuck, iteration,
     no-progress streak, evidence/reason) and `taskGraph` (the DAG below).
   - `useAgentFinish` would-stop gate: before the agent may stop, inspect the
     task graph and check state. Completion requires **all nodes verified AND
     the latest `run_checks` green AND `mark_task_complete` accepted**. If the
     goal isn't evidenced done and budget remains, append a signal sending the
     model back to work — naming the next ready node.
   - **Bounded by construction**: `iteration` cap per session; a no-progress
     streak detector (identical check results) and per-node attempt caps
     trigger `phase=stuck` → settle with a clear report instead of looping.
     Mirrors the graph skill's bounded-repair pattern (max traversals + human
     escalation). Framework backstop: 32 continuation cycles per response.
   - Tool-call offloading + compaction for long sessions (Flue built-in; tune
     `keepRecentTokens` for code work).
5. **Task graph** (amendment 2 — R10):
   - Shape: one JSON DAG in persistent state (`taskGraph`):
     `{ revision, goal, nodes: [{ id, title, status, dependsOn, attempts,
     evidence }] }`. Statuses: `pending → ready → running → verified`, plus
     `blocked` / `failed`. `ready` is derived (all dependencies verified), not
     stored.
   - **Ledger for free**: every graph write goes through Flue persistent state,
     so each revision is atomically recorded in the durable record log (sqlite)
     — crash-safe, restart-safe, inspectable, with full revision history. No
     separate transaction/checksum machinery: the record log *is* the ledger.
   - **Per-instance**: the graph belongs to one conversation. Cross-agent
     shared state and orchestration are out of scope (owner: higher level,
     later).
   - **Reopen semantics**: moving a `verified` node back to `pending` (with a
     reason) resets all transitive dependents to `pending` — a later discovery
     can't leave stale "done" work upstream.
   - Trivial tasks degenerate to a single-node graph (near-zero overhead).
6. **Tools** (`src/tools/`):
   - `run_checks` — repo's test/lint/typecheck commands; bounded output; failures
     returned verbosely, success silent. Records the result (signature) in
     durable state for the loop and no-progress detector.
   - `update_plan` (amendment 2) — full-replacement graph update with
     revision compare-and-swap (stale updates rejected). Validates: acyclic,
     known dependencies, legal status transitions, evidence required for
     `verified`, reopen-resets-dependents. One tool, one write path: the model
     revises the whole plan per call.
   - `mark_task_complete` — completion gate: refuses unless all nodes verified
     and the latest checks are green; records evidence.
   - `report_blocked` — honest exit: records the reason, settles the loop.
   - `web_search` — public-fact lookup via **direct DuckDuckGo search**
     (owner correction 2026-12-10: self-contained in the agent; NOT wired
     through the local agent coordinator — the coding agent is standalone).
     Implementation: DuckDuckGo GET endpoints, `lite.duckduckgo.com/lite/`
     primary with `html.duckduckgo.com/html/` fallback (probed 2026-12-10:
     lite returns real results from the operator's network; html currently
     serves HTTP 202 challenge pages there). HTTP 202 / challenge pages are
     detected and reported honestly, never parsed as empty results. Bounds:
     ≤3 results per search (hard), ≤3 searches per session (state counter).
     Design rules: keep private file contents out of public queries; cite only
     sources the tool actually returned. Live-tested 2026-12-10 (SQLite
     release lookup: search → cited URL → file written → green checks →
     completed).
   - Approval-gated tools for destructive actions (Flue's documented pattern:
     record args + `terminate: true`; decision arrives as a dispatched signal
     through an authenticated route; `execute` idempotent). Deferred to
     stage 3 (no destructive actions in scope yet).
7. **Skills** (`src/skills/`) — agentskills.io format: task-completion
   checklist (live), repo-conventions procedure (stage 3). Progressive
   disclosure keeps the base prompt small.
8. **Subagents** — deferred. The `explorer` delegate is not needed at task
   level; orchestration lives above this agent (owner 2026-12-09). If a future
   stage needs in-agent delegation, note the Flue constraint: inline
   `useSubagent` delegates cannot use persistent state, sandbox, or event
   hooks — a graph-driven agent must be dispatched as a full agent, which is
   the planned shape regardless.
9. **Interfaces** (D5, resolved; amendment 2 adds the briefing):
   - CLI: `flue run src/agents/coding-agent.ts --id <session> --message "..."`
     (continuation: same `--id` again; `--data '<json>'` for the briefing on
     creation).
   - HTTP: `createAgentRouter` mount behind operator token auth; `POST /:id`
     admits submissions (202), `GET /:id` streams events.
   - **Structured briefing** (R12): optional `initialData`
     `{ goal?, workspace?, maxIterations? }` read with `useInitialData()`;
     falls back to the prose message and the `CODE_AGENT_WORKSPACE` env var.
     Makes the agent a clean dispatch target for a future orchestrator.
10. **Persistence** (D5): sqlite adapter — conversation transcripts, persistent
    state (goal loop + task graph), and submission outcomes all durable;
    sessions keyed by conversation id. Continuation (R11) rides the same
    conversation: state and graph resume from the record log.

## Stage 3 — repo-level jobs (amendment 4, 2026-12-10)

Design for the stage-3 requirements (R13–R16). Gate target: minimatch v11
(verified green on the operator's machine 2026-12-10; selection rationale in
the product spec, amendment 4).

1. **Check auto-discovery (R13)** — a pure, unit-testable module
   (`src/tools/check-discovery.ts`) walks a candidate repo tree and returns
   the first confident check command by precedence:
   `package.json` `scripts.test` → Makefile `test` target →
   `.github/workflows/*` test steps → known runner configs
   (jest/vitest/mocha/tap/ubq). `run_checks` consumes the discovered command
   when no explicit command is configured; the result is cached per workspace
   in persistent state (re-discovery only when the cache is empty or the
   manifest changes). No match → the existing honest no-checks path.
2. **Repo-conventions brief (R14)** — at session start (first iteration), the
   agent assembles a bounded brief (token-capped) from the repo's own
   artifacts: CONTRIBUTING.md, README, AGENTS.md/`.claude` instruction files,
   lint/format configs (`.prettierrc*`, oxlint, eslint), tsconfig, and recent
   commit-message style (`git log --oneline -20`). The brief is injected into
   the working context as guidance and recorded in persistent state as
   evidence. Repo docs win over generic defaults on conflict.
3. **Budget profiles (R15)** — profile selection at session start:
   auto-detect (workspace root has `.git` + a package manifest → repo
   profile) or explicit `CODE_AGENT_PROFILE=repo`. Repo-profile recommended
   caps: maxIterations 24, maxSearches 5, nodeAttemptCap 6 (numbers are a
   recommendation pending owner review); env overrides
   (`CODE_AGENT_MAX_*`) keep working as today.
4. **Git discipline (R16)** — a read-only `git_snapshot` tool (current
   branch, dirty-file list, recent commits) run through the existing
   `local()` sandbox; the agent creates `agent/<task-slug>` from the default
   branch at job start and commits there. Completion-gate enforcement in
   `mark_task_complete`: a repo-profile job cannot settle while the workspace
   is on the default branch with uncommitted changes, or without an
   agent-branch commit hash recorded as evidence. The agent never pushes,
   merges, or touches the default branch (push requires explicit operator
   instruction — an R7 destructive-action surface with its approval gate).

## Data ownership

- Conversation + state: sqlite file in the project workspace.
- Code changes: only inside the target repo workspace; git is the audit trail.
- No customer data in v0.1. Model credentials: env/secret reference only.
- **Public-repo hygiene** (owner decision 2026-12-09): no keys, tokens, or secret
  values in the repo or git history — ever. `.env` is gitignored; credentials are
  injected from the environment (Connect bearer via env var). Pre-push secret
  scan is part of the delivery routine. The agent carries no dependency on the
  operator's private LAN infrastructure (owner correction 2026-12-10): web
  search is direct DuckDuckGo, model access is the Connect endpoint.

## Behavior contracts

- Every accepted task settles `completed` / `failed` / `aborted` (Flue contract).
- Interrupted ordinary tool calls settle as unknown-outcome errors the model can
  react to; durable tools (`durable: true` + `step.do`) resume for must-finish work.
- System prompt frozen at init; roster changes narrated as signals; compaction
  rebaselines.
- Security gates run at `useAgentFinish`: "changed code, ran no checks?" /
  "unverified nodes remain?" / "destructive command without approval?" send the
  model back to work.
- Completion gate (amendment 2): `mark_task_complete` requires all task-graph
  nodes `verified` (each with evidence) and the latest `run_checks` green.
- Task-graph updates are compare-and-swap on `revision`; concurrent/stale
  updates are rejected, never silently merged.

## Compatibility

- Flue 2.3.1 (installed); Node ≥ 22.19 (host: 26.5.0).
- Model swappable via provider registration without agent code changes.
- Skills portable to other agentskills.io harnesses.
