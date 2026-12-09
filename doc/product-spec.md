# Product Spec — Flue Coding Agent

Status: **first-pass draft** (2026-12-09). Not approved. Facts are classified as
`supplied` (Dan / project owner), `observed` (verified against sources), `inferred`
(recommendation), or `unresolved` (decision needed — see `doc/open-questions.md`).

## Problem

Solo-operator development work (Gorombo and side projects) spans many repos, droplets,
and scripts. A trustworthy coding agent that can take a bounded task ("fix this",
"add that test", "update this config"), work in a real repository, run checks, and
report honestly would multiply the operator's throughput — but only if it is secure,
observable, and durable.

## Actors

- **Operator (Dan)** — assigns tasks, reviews results, approves spec and any
  destructive actions. (`supplied`: solo operator with agent crew)
- **Agent crew** — this agent, Ollie (phone agent), Codex. The coding agent is a new
  crew member built on Flue. (`supplied`)

## Intended outcome (proposed — unresolved, D1)

A coding agent built on the Flue framework that:

1. Takes a bounded coding task via CLI or HTTP with a persistent conversation id.
2. Works inside a scoped repository workspace with the standard coding toolset
   (read/write/edit/bash/grep/glob via Flue's sandbox).
3. Runs project checks (tests/lint/typecheck) as feedback sensors and self-corrects.
4. Survives crashes/restarts: every accepted task reaches a durable terminal outcome.
5. Reports results with evidence (what changed, what passed, what remains).

## Scope — proposed v0.1 (unresolved, D1)

- Single-repo, single-conversation task sessions.
- Node.js target, sqlite durability (inferred — follows D3/D5 recommendations).
- CLI (`flue run`) + HTTP interface (inferred).
- No multi-tenancy, no public serving, no channel integrations in v0.1.

## Non-goals (proposed)

- Not a replacement for human code review — operator approval gates stay.
- No untrusted/multi-tenant execution in v0.1 (`local()` sandbox is not an isolation
  boundary — Flue docs, observed).
- No Gorombo customer-data workloads until the security posture is decided (see
  constraints).
- No pricing/packaging concerns (internal tool first).

## Requirements (status: all proposed, pending D1)

| ID | Requirement | Status |
|---|---|---|
| R1 | Agent accepts a task message bound to a conversation id | proposed |
| R2 | Agent has a scoped filesystem+shell workspace in a target repo | proposed |
| R3 | Agent runs configurable project checks after edits and reports failures verbosely, success silently | proposed |
| R4 | Accepted tasks settle to completed/failed/aborted across restarts | proposed (Flue-provided) |
| R5 | Destructive actions (push, delete, deploy) require operator approval | proposed |
| R6 | Session transcript + evidence inspectable after the fact | proposed |
| R7 | D1 scope decisions resolved and recorded before implementation starts | open |

## Evidence

- Research: `doc/research/2026-12-09-flue-framework.md`,
  `doc/research/2026-12-09-coding-agent-best-practices.md` (observed, 2026-12-09).
- Flue official docs: agents, hooks, tools, skills, subagents, sandboxes, models,
  durability, agent-behavior pages (observed).
