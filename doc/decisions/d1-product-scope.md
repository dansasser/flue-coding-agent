# D1 Product Scope

- Decision ID: `d1-product-scope`
- Status: `resolved`
- Question: What is the coding agent for, and what is the v0.1 scope?

## Decision

**Owner:** Dan Sasser (via chat, 2026-12-09).

**Choice:** Build a real-good coding agent with real-good loops that can handle full
tasks, staged over time:

- **Beginning:** a coding agent Dan can send a single task to and expect the task to
  be completed — "set a goal and it does the loop, rechecks itself, and rechecks
  itself until it's done."
- **End state:** full repo jobs (multi-file, multi-step work like the kind this
  project's research session performs).
- Staging from task-level to repo-level is explicitly part of the plan ("will be up
  to you to help me how to stage that out").

**Hard requirement:** the self-recheck loop must not get stuck in an eternal loop —
bounded iterations, completion evidence, and escalation when stuck.

## Alternatives considered

- Interactive chat-driven session agent only (no autonomous completion goal).
- Batch task executor (fire-and-forget jobs, no conversational loop).
- Directly jumping to full repo jobs (rejected: staging is preferred).

## Criteria

- Fits Flue's conversation + durability model (observed: submissions, persistent
  state, `useAgentFinish` would-stop gate).
- Loop bounded by construction: iteration caps, check-evidence gates, human
  escalation (best-practices research: bounded repair, "success silent / failures
  verbose").

## Evidence

- Dan Sasser, chat, 2026-12-09 (verbatim intent: "send a task to expect for that
  task to be completed... does the loop and rechecks itself... yet not get stuck in
  an eternal loop").
- `doc/research/2026-12-09-flue-framework.md` (loop machinery available in Flue).

## Consequences

- Product spec scope rewritten around goal-completion with staged task→repo levels.
- Acceptance spec gains the goal-loop termination scenario (A7).
- Architecture commits to: `useAgentFinish` would-stop gate + persistent-state phase
  tracking + bounded iteration budget + completion evidence (passing checks).

## Revisit trigger

- When staging from single tasks to full repo jobs (new acceptance criteria,
  possible subagent orchestration design).
