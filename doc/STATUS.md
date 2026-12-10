# Status & delivery history

The README leads with what the agent is and how to run it; this file carries the
milestone history and delivery record. Verified acceptance evidence lives in
`doc/acceptance-evidence.md`; the lifecycle graphs (`.development-graph/`,
`.development-graph-stage3/`) are the governed record.

## Current status (2026-12-10)

**Stage 3 of 4 built and acceptance-tested.** Four-stage plan: walking skeleton ✓
→ task graph ✓ → repo-level jobs ✓ → fleet/orchestration (out of scope, owner
design).

Since stage 3 (all owner-directed, 2026-12-10):

- **Workspace-confinement guard** — first-party `local()` wrapper enforcing
  workspace confinement at the sandbox fs layer (file tools cannot escape the
  workspace; live-proven on Windows and Linux). D4 amended.
- **HTTP operator auth** (D5 consequence) — bearer-token middleware, fail-closed;
  token via `.env`.
- **Settlement churn warning** — dirty tracked files surfaced to the operator at
  repo-job settlement (warning, never refusal) + never-commit-churn rule.
- **Env plumbing** — dependency-free `.env` loader for the served app;
  `.env.example` added.
- **Linux proof** — full suite (45/45 at the time) and a complete live agent run
  pass on WSL Linux; the agent is platform-neutral by construction and evidence.
- **A7 residual** — honest-escalation branch evidenced (`a7-cap-1`); the
  budget-exhaustion branch remains code-reviewed but not live-fired.

Validation suite: **56/56** (`npm run test:validation`), `tsc --noEmit` clean.

## Milestones

### Stage 3 — repo-level jobs (2026-12-10)

Built and acceptance-tested. The agent works in real repositories: check
commands are **auto-discovered** (package.json → Makefile → CI workflows →
runner configs, cached per workspace with manifest-hash invalidation); a
**repo-conventions brief** is assembled from the repo's own artifacts and
recorded as evidence; **git discipline** is enforced at the completion gate
(work happens on `agent/<task-slug>` branches, the default branch is never
committed to, nothing is pushed without operator instruction); and repo jobs run
under **larger budgets** (profile auto-detected from `.git` + package manifest,
or `CODE_AGENT_PROFILE=repo`). Gate run: a 4-node job on a fresh minimatch
clone added 7 convention-clean tests (449 → 456, independently re-verified),
committed on an agent branch, main untouched. Evidence:
`doc/acceptance-evidence.md` (A12–A15 + regression). Amendment 4 approved by
Dan Sasser 2026-12-10; governed by the stage-3 lifecycle run
(`.development-graph-stage3/`).

### Milestone 2 — task graph (2026-12-09)

Built and acceptance-tested. The agent plans goals as an evidence-gated task DAG
(`update_plan`), works ready nodes, and completes only with every node verified +
green checks. Session continuation, process-kill recovery, honest blocked
reports, and structured briefings (for future orchestration) all verified.
Evidence: `doc/acceptance-evidence.md` (A1–A11). Spec amendment approved by Dan
Sasser 2026-12-09 (governed cycle recorded in the lifecycle graph).

### Milestone 1 — walking skeleton (2026-12-09)

Working. The agent ran a real task end-to-end against the practice fixture:
investigated, fixed the bug, rechecked via `run_checks` (red → green), declared
completion with evidence, and terminated. Specification approved by Dan Sasser
2026-12-09 (lifecycle graph: all spec nodes verified, approval gate recorded).

## Owner amendments (recorded post-approval)

- **Web search** (amendment 3, 2026-12-10): the agent runs its own direct
  DuckDuckGo search (standalone, no LAN dependency). Better web search belongs
  to a future research agent, not this one.
- **Public repo**: no keys or secrets in the repo or git history, ever;
  credentials via environment only; secret scan before every push.
- **Delivery decisions** (2026-12-10): A4 accepted vacuously for v0.1 (no
  destructive tools; approval gate ships with any future destructive surface);
  A5 stays deferred; stage-3 git discipline confirmed (agent commits on a
  working branch, operator merges).
- **Sandbox** (2026-12-10): no third-party sandbox adapter — `local()` stays,
  hardened in first-party code (see the confinement guard above). This agent is
  a general tool that runs on any computer the operator chooses; it is not tied
  to any one machine or product.

## Known boundaries (documented, not hidden)

- **Shell commands are not confined** — by design (repo work needs npm/git).
  Stronger isolation, if a run wants it, is an operator choice made per
  deployment (e.g. run the agent inside a container or VM).
- **Symlink escapes** inside the workspace are not covered by the lexical guard.
- **Checkless directories** (pure file jobs) need a dispatcher-supplied
  `agent-checks.json` — completion cannot be evidenced without checks.
- **Budget-exhaustion branch** — code-reviewed, not live-fired; the
  honest-escalation branch is evidenced instead.