# Acceptance Spec — Flue Coding Agent

Status: **approved 2026-12-09; amended 2026-12-09** (A5 deferred; A8–A11 added
with the task-graph amendment). Scenarios are proposed; acceptance is not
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

## A5 — Context hygiene (DEFERRED)

Deferred with the subagent feature (amendment 2): no in-agent delegation at
task level; orchestration lives above this agent. Re-scoped if a future stage
introduces an `explorer` delegate.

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

## A8 — Task graph lifecycle (amendment 2)

**Given** a multi-step task in a scratch repo (e.g. "add two features and keep
the suite green"), **when** the agent plans it with `update_plan` and works it,
**then**: nodes are worked only when ready (dependencies verified); each node
reaches `verified` with evidence; `mark_task_complete` is accepted only when
all nodes are verified and the latest checks are green; the graph's revision
history is readable from the durable record log.
**Evidence:** transcript showing `update_plan` calls + node progressions; graph
snapshots from the record log; completion declaration referencing node evidence.

## A9 — Reopen invalidation (amendment 2)

**Given** a task with a verified node that a later step contradicts, **when**
the agent reopens that node (back to `pending`, with a reason), **then** its
transitive dependents reset to `pending` and the loop re-verifies them before
completion can be declared.
**Evidence:** graph snapshots before/after the reopen; dependent nodes re-verified
with fresh evidence.

## A10 — Session continuation (amendment 2)

**Given** a session that received one or more submissions, **when** a new
message arrives on the same conversation id (CLI `--id` or HTTP `POST /:id`),
**then** the task graph, iteration budget, and evidence resume from the durable
store and the agent continues coherently (no re-planning from scratch, no
budget reset).
**Evidence:** second submission's transcript showing continued graph state;
state writes in the record log referencing the first submission's graph.

## A11 — Structured briefing (amendment 2)

**Given** a dispatch with `initialData` `{ goal, workspace }` (CLI `--data` or
HTTP creation data), **when** the agent starts, **then** it works the briefed
goal in the briefed workspace; with no briefing it falls back to the prose
message and the `CODE_AGENT_WORKSPACE` env var.
**Evidence:** two runs (briefed + fallback) showing correct goal/workspace
adoption.

## A12 — Check auto-discovery (amendment 4, stage 3)

**Given** an unfamiliar repo with no manually configured check command,
**when** the agent runs `run_checks`, **then** it has discovered the repo's
own check command by the amendment-4 precedence (package.json `scripts.test`
→ Makefile → CI workflow → known runners), runs it, and reports the
discovered command and its result. Nothing discoverable → the honest
no-checks path (A2-style blocked report with unblock instructions), never a
silent pass.
**Evidence:** unit tests over fixture repo trees (each precedence level +
no-match); a live run where the discovered command appears in the transcript
and its result gates completion.

## A13 — Repo-conventions brief (amendment 4, stage 3)

**Given** a repo job with conventions artifacts present (CONTRIBUTING,
README, lint/format configs, agent-instruction files), **when** the session
starts, **then** the agent assembles a bounded conventions brief from those
artifacts, works under it, and the brief is recorded in durable state.
**Evidence:** the recorded brief in the record log; the final diff conforming
to the brief's rules (e.g., formatting/lint conventions followed).

## A14 — Git discipline (amendment 4, stage 3)

**Given** a repo-profile job, **when** the agent works and attempts to
complete, **then** all commits land on an `agent/<task-slug>` branch cut from
the default branch; the default branch is never committed to; `mark_task_complete`
refuses to settle while the workspace is on the default branch with uncommitted
changes or without an agent-branch commit recorded as evidence; the agent
never pushes or merges without explicit operator instruction.
**Evidence:** `git_snapshot` output in the transcript (branch, dirty files,
commits); a negative test where settlement on the default branch is refused;
the default branch's ref unchanged at completion (verified externally).

## A15 — Stage-3 gate run (amendment 4, stage 3)

**Given** the minimatch v11 gate target, **when** the agent is dispatched a
multi-node repo job (task DAG of 2+ nodes), **then** it completes end-to-end
with full evidence: discovered checks (A12), conventions brief (A13), branch +
commits (A14), green checks at settlement, graph-aware completion gate, and
A1–A11 scenarios still passing.
**Evidence:** the gate-run transcript + record log; `doc/acceptance-evidence.md`
entries; the minimatch workspace's git state showing the agent branch and
untouched default branch.

## Out of scope for acceptance (v0.1)

- Multi-tenant or untrusted-input handling.
- Channel integrations (Slack/GitHub).
- Performance/cost benchmarks.
