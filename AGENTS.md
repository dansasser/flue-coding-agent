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

## Current state (2026-12-09, post Milestone 1)

- **Milestone 1 walking skeleton: WORKING (CLI + HTTP).** First live run fixed
  the practice-repo bug end-to-end: investigated, fixed, rechecked via
  `run_checks` (red → green), declared completion with evidence, terminated
  (12 tool calls, sqlite-persisted). HTTP verified: POST → submission → loop →
  `completed` settlement. Spec approved (human gate recorded); owner
  amendments recorded same day.
- **Next**: the staging plan (Q5), more dogfood (incl. the stuck/escalation
  paths and a live `web_search` test), then delivery (complete `implement` →
  `verify-delivery` → `finish`). Lifecycle run
  `b6c4f027-3f9c-4874-9f10-1201ae409697`: 13 nodes verified, `implement` ready.
- Graph tooling runs via **WSL** (needs Linux + Python 3.12; Ubuntu 24.04 has
  3.12.3). Skill root:
  `C:\Users\sasse\.config\opencode\skills\graph-development` →
  `/mnt/c/Users/sasse/.config/opencode/skills/graph-development` in WSL.
- `.env` exists locally (gitignored): Connect key + coordinator URL +
  `CODE_AGENT_WORKSPACE=workspaces/smoke-1`. `data/flue.db` holds sessions.
- npm scripts policy resolved: **esbuild approved** (needed for builds);
  core-js-pure + protobufjs denied (unneeded).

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
- **Amendments (owner, 2026-12-09):**
  - `web_search` tool via Dan's DuckDuckGo tool (Gorombo Local Agent coordinator;
    handoff doc in his Documents under `Codex/2026-12-02/gorombo-web-search/`).
    Coordinator bounds: ≤3 searches + 4 model calls per turn, ≤3 results per
    search. Cite only sources the tool returned (fabricated-link rollback history).
    Keep the LAN endpoint out of this public repo (env config at build).
  - **Public repo: no keys/secrets in the repo or git history, ever.** Credentials
    via environment only. Run a secret scan before every push.
  - Keep this README/AGENTS.md maintained.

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

1. **HTTP mount verification**: `npm run dev` (vite + flue plugin), POST a task
   to `/agents/coding/<id>`, confirm the same loop works over HTTP.
2. **Staging plan** task-level → repo-level (Q5 in `doc/open-questions.md`):
   propose concrete stage gates to Dan.
3. **More dogfood**: a second fixture or a real small repo; exercise the stuck
   path (unwinnable task → `report_blocked`; budget exhaustion → escalation).
4. **Delivery**: complete `implement` → `verify-delivery` (A1–A7 evidence) →
   `finish`; secret scan before every push.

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
