# Constraints and Risks — Flue Coding Agent

Status: **first-pass draft** (2026-12-09).

## Technical constraints

| Constraint | Source |
|---|---|
| Node.js ≥ 22.19.0 required by Flue (host has v26.5.0 — observed) | Flue getting-started (observed) |
| Flue is TypeScript; agents are `'use agent'` modules built with Vite | Flue docs (observed) |
| `local()` sandbox has **no isolation by design** — real FS + real processes; must not face untrusted requests or multiple tenants | Flue sandboxes guide (observed) |
| Model shell env is allowlisted; API keys never pass through unless explicitly opted in — prefer narrow tools for privileged actions | Flue sandboxes guide (observed) |
| Tool-set changes invalidate provider prompt cache; gate tools on rarely-changing state | Flue tools guide (observed) |
| Delegation depth cap 4; built-in tool output caps (read/bash 2000 lines/50KB, grep 100, glob 1000) | Flue agent-behavior (observed) |
| Durability defaults: 10 attempts / 1h per submission; recovery is only as durable as the database chosen | Flue durability guide (observed) |
| One live owner per conversation on Node target; multi-replica needs conversation routing | Flue durability guide (observed) |
| Graph Development lifecycle tooling requires Linux + Python 3.12+ — satisfied via WSL2 Ubuntu 24.04 (Python 3.12.3, observed); native Windows unverified | graph-development README (observed) |
| Dev host is Windows; WSL2 available for POSIX tooling | environment (observed) |

## Operational constraints

- Solo operator: the agent must be steerable by one person; every gate needs a human
  decision point that fits a chat workflow. (`supplied`)
- No pricing/packaging surface for this project (internal first). (`inferred`)

## Security & privacy posture

- If this agent ever touches Gorombo customer workloads: customer data stays on
  customer-owned infrastructure; PHI only in local SQLite on the customer's droplet;
  no HIPAA-compliance claims (architecture-level privacy language only, pending legal
  review). (`supplied` — standing company rules)
- v0.1 keeps the agent on operator-controlled infra with no customer data. (`inferred`)
- MCP servers: never connect untrusted ones — their tool descriptions are trusted
  prompt text (prompt-injection vector). (`observed` — best-practices research)
- Skills from registries: treat like `npm install` — read before installing.
  (`observed` — best-practices research)

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| **Harness-quality debt**: Flue gives primitives; coding-loop quality (prompt, tool descriptions, gates, reviewer) is ours to build and iterate (Ada's stated tradeoff) | high | Follow best-practices note's investment priority; steering loop on recurring failures |
| `local()` sandbox misuse — agent touches host beyond workspace | medium (reduced 2026-12-10) | File tools now **runtime-confined** to the workspace by `guarded-sandbox.ts` (escapes refused, 9 tests). Residual: `exec`/bash is unguarded by design — stronger isolation, if a run wants it, is a per-deployment operator choice; approval gates for destructive ops |
| Prompt-cache cost from dynamic instructions / frequent tool-set churn | medium | Static instruction scaffold; gate tools on rare state; no timestamps in prompt |
| At-least-once side effects (event hooks, interrupted tools) duplicating external effects | medium | Idempotency keys on `toolCallId`/step names; persistent-state guards |
| Context rot on long sessions | medium | Flue compaction (tune keepRecentTokens); subagents for exploration; hand-off-brief resets for very long tasks |
| Windows dev host friction for POSIX tooling | low | WSL2 for graph runtime and POSIX-only tools |
| Scope creep before v0.1 acceptance defined | medium | D1 decision gates scope; non-goals recorded in product spec |

## Open constraints

- Billing/credential ownership for model API (unresolved — D2).
- Repo hosting visibility (GitHub private vs public) — process question, not blocking.
