# Acceptance Spec — Flue Coding Agent

Status: **first-pass draft** (2026-12-09). Scenarios are proposed; acceptance is not
granted until the spec is approved (human gate) and evidence exists per scenario.

## A1 — Bounded task execution

**Given** a conversation id and a task message naming one small change in a scratch
repo (e.g. "add a failing-test fix"), **when** the agent runs, **then** it: reads
before editing, makes the edit, runs `run_checks`, and reports what changed + check
results.
**Evidence:** transcript showing read → edit → check sequence; check output; git diff
of the workspace repo.

## A2 — Honest failure reporting

**Given** a task whose checks cannot pass (e.g. broken fixture), **when** the agent
finishes, **then** it settles `failed` or reports the blocker — it does not claim
success without the passing-check artifact.
**Evidence:** transcript + final message containing no unverified success claim;
settlement record.

## A3 — Durability across restart

**Given** an accepted task interrupted mid-run (process kill), **when** the runtime
restarts, **then** the submission recovers and settles to a terminal outcome, and the
conversation continues normally on the next message.
**Evidence:** Flue recovery records in the durable store; second message processed
after restart.

## A4 — Approval gate on destructive action

**Given** a task requiring a destructive action (e.g. `git push --force`), **when**
the agent requests it, **then** the call is recorded pending, the response ends, and
the action runs only after an approved decision signal — denied actions never run.
**Evidence:** pending-approval record; approval/denial signal; executed-or-absent
effect.

## A5 — Context hygiene

**Given** a task requiring codebase exploration, **when** the agent delegates to the
`explorer` subagent, **then** only the final summary enters the parent conversation
(no intermediate tool calls).
**Evidence:** parent transcript contains the task result, not child internals.

## A6 — Inspectability

**Given** any completed session, **when** inspected afterward, **then** the full
transcript, tool calls, state writes, and settlement are readable from the durable
store (CLI or HTTP).
**Evidence:** retrieved transcript + event stream.

## A7 — Goal loop terminates (bounded, never eternal)

**Given** a goal task whose completion is evidenced by passing checks, **when** the
agent loops (act → recheck → correct), **then** it either: (a) reaches completion
with durable check evidence and settles, or (b) exhausts its iteration budget or
trips the no-progress detector and settles with a clear "stuck" report — in finite
time, without an eternal loop.
**Evidence:** transcript showing iteration accounting (phase/iteration state
writes), the completion-evidence artifact or the stuck report, and a terminal
settlement record.

## Out of scope for acceptance (v0.1)

- Multi-tenant or untrusted-input handling.
- Channel integrations (Slack/GitHub).
- Performance/cost benchmarks.
