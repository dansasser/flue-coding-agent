# AGENTS.md — flue-coding-agent (compaction/session handoff)

Last updated: 2026-12-09 (end of spec phase). This file is the handoff brief for
any agent session working in this repo — read it first after compaction or a fresh
start, then the docs it points to.

## What this project is

A coding agent built on **Flue** (withastro/flue, v2.3.1 installed) — a
goal-completion agent: Dan sends a task, it loops act → recheck (run project
checks) → correct → recheck again **until done with evidence**, bounded so it can
never loop eternally. Staged: individual tasks first, full repo jobs as the end
state. Public repo: https://github.com/dansasser/flue-coding-agent

## Current state (2026-12-10, delivered)

- **Milestone 2 built + acceptance-tested + delivered**: task graph
  (`update_plan` tool, pure validation in `src/tools/plan-validation.ts`, 11
  unit tests), graph-aware completion gate, per-node attempt caps,
  `initialData` briefing, no-checks honest-exit path, **direct DuckDuckGo
  web_search** (owner correction 2026-12-10: standalone, not via the
  coordinator). A1–A11 evidence in `doc/acceptance-evidence.md`; delivery
  decisions recorded (A4 vacuous-accept, stage-3 git discipline confirmed).
- **Lifecycle**: `implement`, `verify-delivery`, `finish` verified; run closed.
- `.env` (gitignored): Connect key + coordinator URL + workspace var.
  `data/flue.db` holds sessions + the record log (graph history).
- npm scripts policy: esbuild approved; core-js-pure + protobufjs denied.
- Graph tooling runs via **WSL** (needs Linux + Python 3.12; Ubuntu 24.04 has
  3.12.3). Skill root:
  `C:\Users\sasse\.config\opencode\skills\graph-development` →
  `/mnt/c/Users/sasse/.config/opencode/skills/graph-development` in WSL.

## Locked decisions (records in `doc/decisions/`)

- **D1** Goal-completion agent with bounded self-recheck loops; staged
  task-level → full repo. Never eternal: iteration cap + no-progress detector +
  escalation (acceptance A7 tests this).
- **D2** Model: Gorombo Connect `qwen4-35b-a3b-512k` on
  `https://connect.gorombo.com/qwen/v1/chat/completions` via a Flue custom
  OpenAI-compatible provider. **Verified live 2026-12-09**: non-streaming, SSE
  streaming, and tool calling all work. Endpoint echoes the model as
  `qwen4-35b-a3b-512k-test` (test alias — handle in provider metadata, spike S1).
  Credential: Connect bearer token from Dan's local key store (see the
  `gorombo-connect` skill for the key-file location) — **never in repo, prompts,
  or logs**.
- **D3** Node.js target. **D4** `local()` sandbox scoped to a workspace cwd
  (trusted host/container/droplet only — NOT an isolation boundary).
- **D5** CLI + HTTP interfaces, sqlite session management.
- **Amendments (owner):**
  - `web_search` — **direct DuckDuckGo search inside the agent** (lite endpoint
    primary, html fallback; owner correction 2026-12-10: NOT via the local
    agent coordinator — the coding agent is standalone; coordinator/fleet is a
    later stage). Bounds: ≤3 results/search, ≤3 searches/session; cite only
    returned URLs.
  - **Public repo: no keys/secrets in the repo or git history, ever.** Credentials
    via environment only. Run a secret scan before every push.
  - Keep this README/AGENTS.md maintained.
  - **Delivery decisions (2026-12-10):** A4 accepted vacuously for v0.1 (no
    destructive tools; any future destructive surface ships with its approval
    gate at stage 3). Stage-3 git discipline confirmed: agent commits on a
    working branch, operator merges.
  - **Better web search → research agent (owner 2026-12-10):** an optional
    search-API backend (Brave/Tavily/Serper via env var) is saved for a future
    research agent, not this coding agent. Direct DuckDuckGo stays as the
    zero-config default here; no evasion work against DDG challenge pages.

## Environment quirks (learned the hard way — don't re-learn)

- **PowerShell 5.1 quoting**: complex inline commands break. Write script files
  for anything non-trivial. Avoid `<` in git format strings (redirect). npm →
  use `npm.cmd`/`npx.cmd` (PS execution policy blocks `.ps1` shims).
- **npm script-approval policy** blocked postinstall scripts at install
  (esbuild included). Run `npm approve-scripts` before Vite builds work (spike S3).
- **Graph runtime via WSL only** (POSIX locking). Pattern:
  `wsl bash -c 'cd /mnt/c/Users/sasse/.config/opencode/skills/graph-development && PYTHONDONTWRITEBYTECODE=1 python3 scripts/<tool>.py ...'`
- **Graph gotchas**: `rewrite_graph.py --apply` needs lifecycle digests from a
  preview run *with* `--actor`/`--authority` (reuse the preview's exact
  `transaction_timestamp`); after a graph mutation, sync `specification-manifest.json`
  `graph_version` by hand, then `specctl.py verify` is the composite gate;
  v1 `invalidate` propagates downstream — `resume` the affected nodes after;
  resolved decisions must be consumed by `verify-specification-set` (validator rule).
- **WSL git on /mnt/c** sees phantom unstaged changes (9p stat dirt) — do git
  history operations with Windows git.
- **hono versions**: `@flue/runtime` bundles its own hono (4.13.x) — pin the
  top-level `hono` to the same version or `tsc` reports duplicate-type errors
  in `app.ts`.
- **`node --test test/` fails on Windows/Node 26** (positional dir not
  resolved); use bare `node --test` (auto-discovery) for cross-platform scripts.
- **Flue persistent state: never `undefined`** — "there is no unset", writes of
  `undefined` throw. An identity-updater read of never-written state returns
  `undefined` too; give such state an explicit sentinel default (see
  `NEVER_RAN` in `src/tools/goal-state.ts`). This bit the first HTTP run.
- **Case sensitivity**: Windows FS is case-insensitive; keep all manifest/graph
  paths lowercase (a past `OPEN-QUESTIONS.md` clash bit us once).

## Next steps (in order)

1. **Stage 3 — repo-level jobs (ENTERED 2026-12-10)**: governed by a NEW
   lifecycle run in `.development-graph-stage3/` (the completed milestone
   1–2 run stays in `.development-graph/`, run_version 54 — never overwrite
   an existing event ledger; init refuses). Amendment 4 drafted across
   product/architecture/acceptance specs (R13–R16, A12–A15); gate target
   **minimatch v11** selected + verified green on this machine (449 tests,
   exit 0). Pending: Dan's approval of amendment 4 (two flagged
   recommendations: budget numbers 24/5/6, git-enforcement shape
   `git_snapshot` + completion-gate), then walk the new run:
   context → define/decisions → verify-specification-set → approve →
   implement (auto-discovery first) → verify-delivery → finish.
2. **Live budget-exhaustion test** (A7 residual): an adversarial task to watch
   the iteration cap escalate — optional, low priority.
3. Fleet/orchestration integration — owner design, later stage (out of scope
   here; the agent is dispatch-ready via R12).
4. **Research agent** (parked 2026-12-10): better web search (optional
   search-API backend via env var) belongs to a future research agent, not
   this coding agent.

## Pointers

- `doc/research/2026-12-09-flue-framework.md` — deep Flue knowledge (hooks,
  sandbox, tools, skills, subagents, durability, limits, Ada case study)
- `doc/research/2026-12-09-coding-agent-best-practices.md` — harness engineering
  synthesis (investigation priority list at the bottom)
- `doc/product-spec.md`, `doc/architecture-spec.md`, `doc/acceptance-spec.md`,
  `doc/constraints-and-risks.md`, `doc/open-questions.md` — the approved spec set
- `development-graph.json` / `.md` — lifecycle truth (graph-development skill
  governs operations on it)
- Standing company rules from the global AGENTS.md apply (no pricing, no
  HIPAA/compliance claims, security-first framing).
