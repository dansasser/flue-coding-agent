# Open Questions — Flue Coding Agent

Status: first-pass inventory (2026-12-09). Material choices are cataloged as
decisions D1–D5 (records in `doc/decisions/`, lineage in `specification-manifest.json`
after sync). Everything else here is an assumption, risk, or non-blocking question.

## Material decisions (open — block affected nodes)

| ID | Question | Status |
|---|---|---|
| D1 | What is the coding agent for, and what is the v0.1 scope? (internal tooling vs product; session agent vs task executor) | open |
| D2 | Primary model/provider and credential ownership? (Anthropic API vs gateway vs local via custom provider) | open |
| D3 | Runtime target: Node.js (local/droplet) vs Cloudflare? | open |
| D4 | Sandbox strategy for v0.1: `local()` scoped cwd (host/container/droplet) vs remote adapter? | open |
| D5 | User interface for v0.1: CLI only, CLI+HTTP, or channel? | open |

## Assumptions (not yet confirmed)

- A1: v0.1 is an internal tool dogfooded on Dan's own repos, not a Gorombo product.
- A2: Node target + sqlite fits v0.1; postgres later if it becomes a service.
- A3: Operator auth for HTTP is "good enough" (token) in v0.1 — no full authn stack.
- A4: Model spend is Dan's Anthropic key during development.

## Non-blocking questions

- Q1: Repo hosting — push to GitHub (dansasser)? Private (recommended) or public?
- Q2: Git identity for commits in this repo is currently a placeholder
  (`dansasser@users.noreply.github.com`) — set the real one.
- Q3: Which scratch/target repos should v0.1 dogfood on first?
- Q4: Does Dan want the agent reachable from Ollie/Codex crew workflows later
  (affects D5)?

## Risks carried from research

- Harness-quality debt is the core risk (Ada's tradeoff): primitives ≠ tuned coding
  loop. Mitigation = investment priority in
  `doc/research/2026-12-09-coding-agent-best-practices.md`.
- `local()` sandbox is not an isolation boundary — deployment context must match.

## Research knowledge map (what tracks what)

- Flue mechanics → `doc/research/2026-12-09-flue-framework.md`
- Harness best practices → `doc/research/2026-12-09-coding-agent-best-practices.md`
- Lifecycle truth → `development-graph.json` (canonical) / `development-graph.md`
  (generated view)
- Decision lineage → `specification-manifest.json`
