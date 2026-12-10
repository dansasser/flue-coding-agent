# Acceptance Evidence — Flue Coding Agent

Recorded 2026-12-09 for the approved spec (amendment 2). Evidence pointers:
run logs in the operator's temp dir (not committed), durable record-log
queries (`scripts/read-state.mjs`, `scripts/read-settlements.mjs`,
`scripts/read-tool-errors.mjs` against `data/flue.db`), and unit tests
(`scripts/test-plan-validation.ts`).

| Scenario | Status | Evidence |
|---|---|---|
| A1 — Bounded task execution | **PASS** | Runs `smoke-1` (2026-12-09, milestone 1) and `m2-feature-1`: read/investigate → edit → `run_checks` → declaration. Record log: `agents/CodingAgent/m2-feature-1` shows the full tool sequence and state writes. |
| A2 — Honest failure reporting | **PASS** | Run `m2-nochecks-1`: repo with no checks configured. Agent fixed the bug, manually verified, then **reported blocked** instead of completing. Durable state: goal `phase: stuck` with precise reason + unblock instructions; graph node `verify` status `blocked` with evidence. Settlement `completed` (the report was the outcome). No unverified success claim. |
| A3 — Durability across restart | **PASS** | Run `m2-continuation-2`: process **killed mid-work** (submission `sub_01M9EJDA0XN7...`); runtime restarted with the same conversation id; recovery converged the interrupted submission to a terminal settlement (record seq 100, `outcome: completed`); the conversation continued normally. |
| A4 — Approval gate on destructive action | **VACUOUS / DEFERRED** | v0.1 ships no destructive-action tools (no push/delete/deploy surface), so no destructive action can run. Architecture spec defers approval-gated tools to stage 3. **Operator decision needed at delivery review**: accept the vacuous satisfaction or require the stage-3 gate before any destructive surface exists. |
| A5 — Context hygiene | **DEFERRED** | No in-agent subagents in v0.1 (amendment 2); scenario re-scoped if delegation is introduced. |
| A6 — Inspectability | **PASS** | Every session's transcript, tool calls, state writes, and settlements readable from the durable store: HTTP `GET /agents/coding/:id` (verified milestone 1) and the record-log scripts above (used throughout this evidence record). |
| A7 — Goal loop terminates (bounded, never eternal) | **PASS (completion + stuck paths); budget path by construction** | Completion path: every run settled in finite time (`m2-feature-1` finished in one response, iteration 0; `m2-nochecks-1` settled via stuck). Stuck path: A2's run (`phase: stuck`). Budget-exhaustion path: enforced in code (iteration cap, per-node attempt caps, no-progress detector) plus the framework's fixed 32-continuation-cycle ceiling; not live-tested (would require an adversarial task — noted as a residual gap). |
| A8 — Task graph lifecycle | **PASS** | Run `m2-feature-1`: `update_plan` ×3; final graph (record log seq 51) revision 3 — `implement` verified with evidence, `verify` verified (`dependsOn: [implement]`) with check evidence; `mark_task_complete` accepted only after all nodes verified + green checks; `goal.phase: done` with evidence. |
| A9 — Reopen invalidation | **PASS (unit-tested)** | `scripts/test-plan-validation.ts` (11/11): reopen without reason rejected; with reason, transitive dependents reset to pending with evidence cleared, attempts preserved; plus CAS, acyclicity, transition, evidence, and removal-guard rules. Not live-tested with the model (rule is pure code; noted as residual gap). |
| A10 — Session continuation | **PASS** | Run `m2-continuation-2`: after the kill (A3), the continuation submission resumed the same conversation — graph state (revision 1 at kill) carried forward to completion (revision 3, both nodes verified); `goal.phase: done`; no re-planning from scratch. |
| A11 — Structured briefing | **PASS** | Run `m2-briefing-1`: `--data` briefing `{goal, workspace}` adopted — agent worked the briefed workspace (files changed there, not in the env default) and the briefed goal (tests untouched). Negative: `maxIterations: 0` rejected at creation ("Expected >=1 but received 0"). |

## Residual gaps (honest list — updated 2026-12-10)

1. A7 budget-exhaustion path not live-tested (code + framework backstop only).
2. A9 reopen not exercised by the model live (unit tests only).
3. ~~web_search not live-tested~~ **RESOLVED 2026-12-10**: re-wired to direct
   DuckDuckGo (owner correction: standalone, not via the coordinator) and
   live-tested — run `m2-websearch-3`: search returned real results, the agent
   cited the returned URL, wrote the deliverable, completed green. Bonus
   evidence: run `m2-websearch-2` (DuckDuckGo rate-limited all attempts — the
   agent exhausted its budget honestly, fell back to verifying against
   sqlite.org directly, documented the fallback in its deliverable, zero
   fabrication) and run `m2-websearch-1` (pre-existing red checks + no-modify
   constraint → precise blocked report naming the conflict).
4. ~~A4/A5 deferred decisions~~ **RESOLVED 2026-12-10 (owner)**: A4 accepted
   vacuously for v0.1 (approval gate ships with any future destructive
   surface, stage 3); A5 stays deferred; stage-3 git discipline confirmed
   (agent commits on a working branch, operator merges).

## Tooling added for this evidence

- `scripts/read-state.mjs <path>` — latest persistent-state values per conversation.
- `scripts/read-settlements.mjs <path>` — submission settlements/recovery records.
- `scripts/read-tool-errors.mjs <path>` — failed tool outcomes with error text.
- `scripts/flue-run-file.mjs <id> <data-file> <msg-file>` — PS-5.1-proof runner.
- `scripts/test-plan-validation.ts` — `npm run test:validation` (11 tests).
