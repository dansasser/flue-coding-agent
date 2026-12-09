# Open Questions — Flue Coding Agent

Status: inventory updated 2026-12-09 after D1–D5 resolution. Material choices are
cataloged as decisions (records in `doc/decisions/`, lineage in
`specification-manifest.json`). Everything below is an assumption, risk, or
non-blocking question.

## Material decisions — ALL RESOLVED (2026-12-09)

| ID | Choice | Record |
|---|---|---|
| D1 | Goal-completion coding agent with bounded self-recheck loops; staged task-level → full repo jobs | `doc/decisions/d1-product-scope.md` |
| D2 | Gorombo Connect `qwen4-35b-a3b-512k` (`/qwen/v1/chat/completions`), custom OpenAI-compatible provider; streaming + tool calling verified | `doc/decisions/d2-model-provider.md` |
| D3 | Node.js target | `doc/decisions/d3-runtime-target.md` |
| D4 | `local()` sandbox scoped to workspace cwd (trusted host only) | `doc/decisions/d4-sandbox-strategy.md` |
| D5 | CLI + HTTP with sqlite session management | `doc/decisions/d5-user-interface.md` |

## Implementation spikes (not decisions — verify during build)

- S1: Flue custom-provider metadata for the Connect route: contextWindow (512K),
  reasoning flags, and the `-test` alias the endpoint echoes. Confirm compaction
  thresholds behave with the real window.
- S2: Iteration-budget sizing for the goal loop (N recheck cycles) + no-progress
  detector thresholds — tune against dogfood tasks (relates to Q3).
- S3: `npm approve-scripts` for esbuild postinstall on this host before Vite builds
  work (npm script-approval policy blocked it at install time).

## Assumptions (not yet confirmed)

- A1: v0.1 is dogfooded on Dan's own repos, not customer work.
- A2: sqlite session store is sufficient for v0.1 single-operator load.
- A3: HTTP auth is operator token ("good enough") in v0.1 — no full authn stack.
- A4: Connect bearer usage rides Dan's existing Connect billing/limits.

## Non-blocking questions

- Q1: ~~Repo hosting~~ **RESOLVED 2026-12-09**: public GitHub repo; owner
  directed "leave out keys" — public-repo hygiene added to architecture spec.
- Q2: ~~Git identity~~ **RESOLVED 2026-12-09**: Daniel T Sasser II
  <contact@gorombo.com> (from the owner's GitHub account); history rewritten.
- Q3: **PROPOSED**: milestone 1 dogfoods on a purpose-built fixture repo (safe,
  reproducible); graduate to real repos (e.g. dansasser/plans) once the loop is
  proven. "Dogfooding" = using our own agent on real tasks. Feeds S2.
- Q4: Should the agent be reachable from Ollie/Codex crew workflows later?
  (Flue channels — GitHub first — would be the surface; deferred per D5.)
- Q5: Staging plan task→repo: propose concrete stage gates when drafting the
  implementation plan (D1 says staging design is ours to propose).
- Q6: Web-search integration shape (owner amendment 2026-12-09): direct DDG
  search endpoint vs coordinator chat wrapper — build spike decides; bounds and
  citation rules already recorded in the architecture spec.

## Risks carried from research

- Harness-quality debt is the core risk (Ada's tradeoff): primitives ≠ tuned coding
  loop. Mitigation = investment priority in
  `doc/research/2026-12-09-coding-agent-best-practices.md`.
- `local()` sandbox is not an isolation boundary — deployment context must match.
- Eternal-loop risk is a **hard requirement** to solve (D1): bounded iterations +
  no-progress detection + escalation, enforced in code (A7 acceptance).

## Research knowledge map (what tracks what)

- Flue mechanics → `doc/research/2026-12-09-flue-framework.md`
- Harness best practices → `doc/research/2026-12-09-coding-agent-best-practices.md`
- Connect endpoint facts → `doc/decisions/d2-model-provider.md` (evidence section)
- Lifecycle truth → `development-graph.json` (canonical) / `development-graph.md`
  (generated view)
- Decision lineage → `specification-manifest.json`
