# AGENTS.md — flue-coding-agent (compaction/session handoff)

Last updated: 2026-12-10 (stage 3 delivered). This file is the handoff brief for
any agent session working in this repo — read it first after compaction or a fresh
start, then the docs it points to.

## What this project is

A coding agent built on **Flue** (withastro/flue, v2.3.1 installed) — a
goal-completion agent: Dan sends a task, it loops act → recheck (run project
checks) → correct → recheck again **until done with evidence**, bounded so it can
never loop eternally. Staged: individual tasks first, full repo jobs as the end
state. Public repo: https://github.com/dansasser/flue-coding-agent

**Scope correction (owner, 2026-12-10):** this is a general tool that runs on any
computer the operator chooses (Windows, WSL, Linux) — it is NOT a Gorombo
customer-facing product and is not tied to any droplet or deployment model. The
Gorombo per-customer droplet model is about Ollie; do not conflate the two in
docs, comments, or answers.

## Current state (2026-12-10, stage 3 + hardening + loose ends closed)

- **HTTP operator auth (D5 consequence, 2026-12-10):** bearer-token middleware
  (`src/shared/http-auth.ts`) on the whole HTTP surface; timing-safe compare;
  fails closed (503) when `CODE_AGENT_HTTP_TOKEN` is unset. Token lives in
  `.env` (placeholder in `.env.example`); live-verified 401/401/pass against
  the real dev server. Env plumbing: `src/shared/load-env.ts` (dotenv
  semantics) at app-module scope — vite alone doesn't put `.env` into
  `process.env` for the app.
- **Settlement churn fix (2026-12-10):** `settlementChurnWarning` surfaces
  dirty tracked files (build churn) to the operator at repo-job settlement —
  warning, never refusal; plus a "never commit build churn" working-agreement
  rule. A7 residual (`a7-cap-1`): impossible task settled via honest
  `report_blocked` — no loop, no false completion; the budget-exhaustion
  branch itself remains not-live-fired (optional follow-up).
  `test:validation` now **56/56**.
- **Workspace-confinement guard (2026-12-10, owner-directed hardening)**: no
  third-party adapter — `local()` stays, wrapped in first-party
  `src/shared/guarded-sandbox.ts`. Empirical probe proved vanilla `local()` does
  NOT confine (traversal/abs/parent/exec all allowed; env allowlist IS enforced).
  The guard enforces workspace confinement at the sandbox fs layer (file tools);
  `exec`/bash is unconfined by design — the agent runs on any computer the
  operator chooses, and stronger isolation, if a run wants it, is a
  per-deployment operator choice, not a property of the agent.
  `scripts/test-guarded-sandbox.ts` 9/9 (incl. differential baseline),
  `test:validation` 45/45, live smoke `smoke-guard-2` confirmed a real refusal
  through the runtime. D4 amended (see `doc/decisions/d4-sandbox-strategy.md`).
  Platform-neutral (Node `path`) — **proven on Linux**: full suite 45/45 AND a
  full live agent run (`wsl-smoke-1`) on WSL node v24.22.3 (2026-12-10) — the
  `/etc/passwd` probe was refused by the guard, completion accepted. See
  environment quirks for the interop trap + NAT/endpoint notes.
- **Linux run environment (WSL):** `~/flue-linux` — clone of main + Linux
  `npm install` + nvm node v24.22.3, set up 2026-12-10 for live Linux runs.
  Refresh with `git pull && npm install` when main moves; its `.env` must not
  carry the `GOROMBO_CONNECT_BASE_URL` LAN override (WSL NAT can't route it).
- **Stage 3 built + acceptance-tested**: check auto-discovery (pure module,
  16 unit tests, per-workspace cache keyed on the package.json manifest
  hash), repo-conventions brief (assembled from the repo's own artifacts,
  recorded as evidence), git discipline (read-only `git_snapshot` +
  completion-gate enforcement: agent-branch commits required, default branch
  never committed to, nothing pushed), budget profiles (repo: 24/5/6,
  auto-detected or `CODE_AGENT_PROFILE`). Gate run `m3-gate-1`: 4-node DAG on
  a fresh minimatch clone, +7 convention-clean tests (449→456, independently
  re-verified), commit `5328159` on `agent/readme-test-coverage`, main
  untouched. Regression `m3-regression-1`: task-profile jobs unchanged.
  A12–A15 evidence in `doc/acceptance-evidence.md`; `npm run test:validation`
  → 36/36.
- **Lifecycle**: stage-3 run (`.development-graph-stage3/`) — amendment 4
  approved by Dan 2026-12-10 ("Approved", incl. budget numbers + gate shape);
  `implement` → `verify-delivery` → `finish` being recorded. The milestone
  1–2 run (`.development-graph/`, run_version 54) is closed and preserved.
- `.env` (gitignored): Connect key + HTTP auth token (`CODE_AGENT_HTTP_TOKEN`)
  + workspace var. `.env.example` documents all vars (placeholders only).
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

- **WSL NAT vs the `.env` LAN endpoint override**: `.env` sets
  `GOROMBO_CONNECT_BASE_URL` to a direct LAN address:port. That address is NOT
  reachable from WSL's NAT network (connect times out; the host doesn't even
  answer ping from WSL), while the default public base URL
  (`connect.gorombo.com`, config.ts fallback) IS reachable from WSL. For any
  WSL/Linux run, strip the `GOROMBO_CONNECT_BASE_URL` override from the run
  clone's `.env` and let config.ts use the public default. (Windows runs keep
  the LAN override — it works there.) Verified 2026-12-10.
- **WSL node interop trap**: in WSL, bare `node` — even after `source
  ~/.nvm/nvm.sh && nvm use` — can resolve to the **Windows** node binary via
  interop (`process.platform` reports `win32`, silently faking a "Linux" run).
  WSL already has nvm v0.40.4 + node v24.22.3; for genuine Linux runs invoke
  the binary by absolute path: `/home/sasse/.nvm/versions/node/v24.22.3/bin/node`.
  Verified 2026-12-10: full 45-test suite passes on it. The win-installed
  `node_modules` is fine for the pure-JS test suites; a full live agent run on
  Linux would need a Linux `npm install` (esbuild & co. are win32-flavored) —
  not done, not claimed.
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

1. **Stage 4 — fleet/orchestration**: OUT OF SCOPE here, owner design (Dan:
   "we'll decide later how they all orchestrate together"). The agent is
   dispatch-ready via R12 (`initialData` briefing) when that stage comes.
2. **Budget-exhaustion branch live-fire (A7 residual, optional)**: the
   honest-escalation branch is evidenced (`a7-cap-1`); forcing the cap branch
   specifically needs a fixture the model can't honestly escape (e.g. a
   confusing-but-plausibly-fixable check failure) — low priority.
3. **Research agent** (parked 2026-12-10): better web search (optional
   search-API backend via env var) belongs to a future research agent, not
   this coding agent. Direct DuckDuckGo stays as the zero-config default here.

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
