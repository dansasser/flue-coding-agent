---
name: task-completion
description: The verified way to finish a coding task — checks green, completion declared with evidence, or blocked reported honestly. Consult before marking any task done.
---

# Task completion checklist

A task is complete only when ALL of these are true:

1. **The goal is addressed.** Every part of the user's request is implemented,
   or explicitly reported as blocked with a precise reason.
2. **Checks are green.** `run_checks` passed on the CURRENT state of the
   workspace. A green from before your last edit does not count — re-run after
   your final change.
3. **The diff is sane.** Changes are minimal and scoped to the goal: no
   drive-by edits, no leftover debug code, no secrets or credentials written
   into any file.
4. **Completion is declared.** Call `mark_task_complete` with evidence: which
   files you changed, why the change satisfies the goal, and the check results.

## If you cannot complete

Call `report_blocked` with: what you tried, the precise blocker, and what the
operator would need to provide. Then STOP. Do not retry the same failing
approach a fourth time, and do not declare completion out of optimism.

## Anti-patterns (these burn the loop budget)

- Editing, then finishing without re-running checks.
- Re-running checks after an identical edit — that is no progress; change
  something or report blocked.
- Declaring completion from memory instead of the latest check run.
- Searching the web for things that are in the repository (grep first).
