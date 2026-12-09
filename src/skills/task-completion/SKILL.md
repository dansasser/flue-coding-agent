---
name: task-completion
description: The verified way to finish a coding task — a verified task graph, green checks, completion declared with evidence, or blocked reported honestly. Consult before marking any task done.
---

# Task completion checklist

A task is complete only when ALL of these are true:

1. **The plan exists and is honest.** `update_plan` has a graph covering the
   whole goal. Every node that was worked is `verified` with evidence; nodes
   whose premise changed were reopened (with a `reopenReason`) and re-verified.
2. **The goal is addressed.** Every part of the request is implemented, or
   explicitly reported as blocked with a precise reason.
3. **Checks are green.** `run_checks` passed on the CURRENT state of the
   workspace. A green from before your last edit does not count — re-run after
   your final change.
4. **The diff is sane.** Changes are minimal and scoped to the goal: no
   drive-by edits, no leftover debug code, no secrets or credentials written
   into any file.
5. **Completion is declared.** Call `mark_task_complete` with evidence: which
   files you changed, why the change satisfies the goal, and the check results.
   It refuses unless every node is verified and the latest checks are green.

## Working the graph

- Mark a node `running` before working it; `verified` requires evidence
  (what changed, why it satisfies the node).
- Work only ready nodes (dependencies verified). The loop tells you the next
  ready node if you ask by stopping.
- Revising the plan: submit the WHOLE graph with the current `revision`
  (compare-and-swap). Stale revisions are rejected.

## If you cannot complete

Call `report_blocked` with: what you tried, the precise blocker, and what the
operator would need to provide. Then STOP. Do not retry the same failing
approach a fourth time, and do not declare completion out of optimism.

## Anti-patterns (these burn the budget)

- Editing, then finishing without re-running checks.
- Re-running checks after an identical edit — that is no progress; change
  something or report blocked.
- Declaring completion from memory instead of the latest check run.
- Verifying a node without evidence, or leaving a contradicted node verified.
- Searching the web for things that are in the repository (grep first).
