# Architecture Spec — Flue Coding Agent

Status: **first-pass draft** (2026-12-09). Items marked ⚠ depend on open decisions
(D1–D5 in `doc/open-questions.md`); they record the recommended shape, not approved
fact.

## System boundary

```
Operator (CLI / HTTP)
        │
        ▼
┌─────────────────────────────────────────────┐
│ Flue runtime (Node target)                  │
│  ┌───────────────────────────────────────┐  │
│  │ CodingAgent ('use agent')             │  │
│  │  useModel(⚠ D2)                       │  │
│  │  useSandbox(local({cwd: workspace}))  │  │  ⚠ D4
│  │  useTool(checks, gates)               │  │
│  │  useSkill(repo-conventions, ...)      │  │
│  │  useSubagent(explorer)                │  │
│  │  usePersistentState(phase, ...)       │  │
│  └───────────────────────────────────────┘  │
│  submissions queue · durability · recovery  │
│  db: sqlite (⚠ D5)                          │
└─────────────────────────────────────────────┘
        │
        ▼
Target repository workspace (scoped cwd)
```

## Components

1. **Agent module** `src/agents/coding-agent.ts` — `'use agent'`; returns role
   instructions; composes hooks. Durable identity pinned via `agentName` static
   (Flue best practice, observed).
2. **Sandbox** — `local()` from `@flue/runtime/node` scoped to a per-conversation
   workspace dir (⚠ D4: v0.1 recommendation is `local()` inside a container or
   dedicated droplet for anything touching real systems). Workspace discovery gives
   the agent the repo's `AGENTS.md` + directory listing at init.
3. **Model** — specifier from persistent-state-driven config (⚠ D2). Escalation
   pattern (cheap → strong) via `usePersistentState` + computed `useModel` arg;
   changes are submission-scoped (Flue docs, observed). Custom-provider registration
   available for gateway/local models if needed.
4. **Tools** (`src/tools/`):
   - `run_checks` — run the target repo's test/lint/typecheck commands; bounded
     output; failures returned verbosely, success silent (best-practices: sensors).
   - Approval-gated tools for destructive actions (Flue's documented approval-gate
     pattern: record args + `terminate: true`; decision arrives as a dispatched
     signal through an authenticated route; `execute` idempotent).
5. **Skills** (`src/skills/`) — agentskills.io format: repo-conventions procedure,
   task-completion checklist. Progressive disclosure keeps the base prompt small.
6. **Subagents** — `explorer` delegate for codebase research (fresh context, shares
   sandbox, returns final summary only). Depth cap 4 respected.
7. **Interfaces** (⚠ D5):
   - CLI: `flue run src/agents/coding-agent.ts --id <task> --message "..."`.
   - HTTP: `createAgentRouter` mount behind operator auth; `POST /:id` admits
     submissions (202), `GET /:id` streams events.
8. **Persistence** — sqlite adapter for v0.1 (⚠ D5); `@flue/postgres` when it
   becomes a service. Conversation transcripts, persistent state, and submission
   outcomes all live here.

## Data ownership

- Conversation + state: Flue's durable store (sqlite file in workspace).
- Code changes: only inside the target repo workspace; git is the audit trail.
- No customer data in v0.1 (see constraints).

## Behavior contracts

- Every accepted task settles `completed` / `failed` / `aborted` (Flue contract).
- Interrupted ordinary tool calls settle as unknown-outcome errors the model can
  react to; durable tools (`durable: true` + `step.do`) resume for must-finish work.
- System prompt frozen at init; roster changes narrated as signals; compaction
  rebaselines (Flue agent-behavior, observed).
- Security gates run at `useAgentFinish` (would-stop point): "changed code, ran no
  checks?" / "destructive command without approval?" send the model back to work.

## Compatibility

- Flue 2.x stable; Pi provider set. Models swappable via specifier without code
  changes (observed).
- Skills portable to other agentskills.io harnesses (observed).
