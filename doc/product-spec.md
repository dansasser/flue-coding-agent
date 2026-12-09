# Product Spec — Flue Coding Agent

Status: **first-pass draft** (2026-12-09), material decisions D1–D5 **resolved**
(2026-12-09, records in `doc/decisions/`). Not yet stakeholder-approved as a spec.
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
| R9 | Web search tool for public facts (owner's DuckDuckGo tool via the Gorombo Local Agent coordinator) | added by owner 2026-12-09 |

## Owner amendments (2026-12-09, post-approval)

- **Web search**: the agent must have web search tools — Dan's DuckDuckGo tool
  (Gorombo Local Agent coordinator). (`supplied`)
- **Public repo**: this repository will be public — no keys or secrets in the repo
  or its history; credentials via environment only. (`supplied`)
- **README**: keep a maintained README. (`supplied`)

## Evidence

- Decision records D1–D5: `doc/decisions/` (resolved 2026-12-09).
- Research: `doc/research/2026-12-09-flue-framework.md`,
  `doc/research/2026-12-09-coding-agent-best-practices.md`.
- Flue official docs (observed, 2026-12-09).
