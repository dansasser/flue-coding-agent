# Architecture Spec — Flue Coding Agent

Status: **first-pass draft** (2026-12-09). Material decisions D1–D5 resolved
(2026-12-09, `doc/decisions/`). Remaining ⚠ items are implementation spikes, not
open product decisions.

## System boundary

```
Operator (CLI / HTTP + token auth)
        │
        ▼
┌─────────────────────────────────────────────┐
│ Flue runtime (Node target)                  │
│  ┌───────────────────────────────────────┐  │
│  │ CodingAgent ('use agent')             │  │
│  │  useModel('gorombo/qwen4-35b-a3b-512k')│ │  D2 custom provider
│  │  useSandbox(local({cwd: workspace}))  │  │  D4
│  │  useTool(run_checks, approval gates)  │  │
│  │  useSkill(repo-conventions, ...)      │  │
│  │  useSubagent(explorer)                │  │
│  │  usePersistentState(phase, iteration) │  │  goal-loop state
│  └───────────────────────────────────────┘  │
│  submissions queue · durability · recovery  │
│  db: sqlite (D5 session management)         │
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
4. **Goal loop** (D1 core — the heart of this agent):
   - Persistent state: `phase` (planning/executing/verifying/done/stuck),
     `iteration`, `completion_evidence`, `streak_without_progress`.
   - `useAgentFinish` would-stop gate: before the agent may stop, check
     completion evidence (checks passed, diff sane); if the goal isn't evidenced
     done and budget remains, append a signal sending the model back to work.
   - **Bounded by construction**: `iteration` cap per session (e.g. N recheck
     cycles); a no-progress streak detector (same failing checks, no diff change)
     triggers `phase=stuck` → settle with a clear report to the operator instead of
     looping. Mirrors the graph skill's bounded-repair pattern (max traversals +
     human escalation).
   - Tool-call offloading + compaction for long sessions (Flue built-in; tune
     `keepRecentTokens` for code work).
5. **Tools** (`src/tools/`):
   - `run_checks` — repo's test/lint/typecheck commands; bounded output; failures
     returned verbosely, success silent.
   - `web_search` — public-fact lookup via the owner's DuckDuckGo web-search tool
     (Gorombo Local Agent coordinator; see the 2026-12-02 web-search handoff).
     Coordinator's tested bounds: up to 3 searches and 4 model calls per turn, up
     to 3 titles/URLs/snippets per search. Design rules: keep private file
     contents out of public queries; cite only sources the tool actually returned
     (the coordinator's first deployment rolled back over a fabricated link);
     LAN endpoint details stay out of this public repo (env config at build
     time). ⚠ Spike: direct search endpoint vs coordinator chat wrapper —
     decide during the build spike.
   - Approval-gated tools for destructive actions (Flue's documented pattern:
     record args + `terminate: true`; decision arrives as a dispatched signal
     through an authenticated route; `execute` idempotent).
6. **Skills** (`src/skills/`) — agentskills.io format: repo-conventions procedure,
   task-completion checklist. Progressive disclosure keeps the base prompt small.
7. **Subagents** — `explorer` delegate for codebase research (fresh context, shares
   sandbox, final summary only). Depth cap 4.
8. **Interfaces** (D5, resolved):
   - CLI: `flue run src/agents/coding-agent.ts --id <session> --message "..."`.
   - HTTP: `createAgentRouter` mount behind operator token auth; `POST /:id`
     admits submissions (202), `GET /:id` streams events.
9. **Persistence** (D5): sqlite adapter — conversation transcripts, persistent
   state, and submission outcomes all durable; sessions keyed by conversation id.

## Data ownership

- Conversation + state: sqlite file in the project workspace.
- Code changes: only inside the target repo workspace; git is the audit trail.
- No customer data in v0.1. Model credentials: env/secret reference only.
- **Public-repo hygiene** (owner decision 2026-12-09): no keys, tokens, or secret
  values in the repo or git history — ever. `.env` is gitignored; credentials are
  injected from the environment (Connect bearer via env var, DDG coordinator
  endpoint via env var). Pre-push secret scan is part of the delivery routine.

## Behavior contracts

- Every accepted task settles `completed` / `failed` / `aborted` (Flue contract).
- Interrupted ordinary tool calls settle as unknown-outcome errors the model can
  react to; durable tools (`durable: true` + `step.do`) resume for must-finish work.
- System prompt frozen at init; roster changes narrated as signals; compaction
  rebaselines.
- Security gates run at `useAgentFinish`: "changed code, ran no checks?" /
  "destructive command without approval?" send the model back to work.

## Compatibility

- Flue 2.3.1 (installed); Node ≥ 22.19 (host: 26.5.0).
- Model swappable via provider registration without agent code changes.
- Skills portable to other agentskills.io harnesses.
