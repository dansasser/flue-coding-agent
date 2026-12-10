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

## Implementation spikes — status after Milestone 1 (2026-12-09)

- S1: **RESOLVED** — provider registered with `contextWindow: 512000`,
  `maxTokens: 16384`, `reasoning: false`; the `-test` alias the endpoint echoes
  caused no validation issues (CLI + HTTP both work). Compaction threshold
  behavior with the real window: still to observe in long sessions.
- S2: **IN PROGRESS** — defaults set (`CODE_AGENT_MAX_ITERATIONS=12`,
  `CODE_AGENT_MAX_SEARCHES=3`); tune against dogfood tasks (relates to Q3).
- S3: **RESOLVED** — esbuild postinstall approved (needed for builds);
  core-js-pure + protobufjs denied (unneeded).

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
- Q3: **PARTIALLY RESOLVED**: milestone 1 dogfooded on the purpose-built
  fixture repo (`fixtures/practice-repo`); graduation to real repos is stage 3
  of the staging plan. Feeds S2.
- Q4: Should the agent be reachable from Ollie/Codex crew workflows later?
  (Flue channels — GitHub first — would be the surface; deferred per D5. Note:
  the owner separately envisions an orchestrating agent above this one —
  dispatch-target readiness R12 covers that shape.)
- Q5: ~~Staging plan~~ **RESOLVED (proposed)** 2026-12-09: four stage gates in
  `doc/product-spec.md` (walking skeleton ✓ → task graph → repo-level jobs →
  fleet/orchestration out of scope).
- Q6: ~~Web-search integration shape~~ **RESOLVED + CORRECTED**: initially
  wired through the local agent coordinator; owner correction 2026-12-10 —
  the coding agent is standalone and gets its own direct DuckDuckGo search
  (lite endpoint primary, html fallback). Coordinator/fleet integrations are
  a later stage, not this agent's concern.
- Q7: **NEW (owner 2026-12-09)**: orchestration + cross-agent shared state are
  out of scope for this agent — owner design, later. The agent only needs to be
  a clean dispatch target (R12) and keep its task graph per-instance.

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
