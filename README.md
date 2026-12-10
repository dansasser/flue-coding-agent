# flue-coding-agent

[![CI](https://github.com/dansasser/flue-coding-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/dansasser/flue-coding-agent/actions/workflows/ci.yml)
![Node ≥ 22.19](https://img.shields.io/badge/node-%E2%89%A522.19-brightgreen)
[![License: ISC](https://img.shields.io/badge/license-ISC-blue)](LICENSE)
![Built with Flue](https://img.shields.io/badge/built%20with-Flue-8a63d2)

**A goal-completion coding agent built on [Flue](https://flueframework.com).**
Give it a goal; it plans, works a task graph, rechecks with real commands, and
proves completion with evidence — or reports blocked honestly. It never claims
"done" without a green check to show for it.

![A real run: goal in, evidence out](assets/demo.gif)

*A real run, unedited: the agent plans, implements, and verifies until the
test suite is green — then commits on its own branch and stops.*

```text
  goal ──► update_plan ──► task graph (DAG of evidence-gated nodes)
                │
                ▼
        ┌─► work a ready task ──► file edits / shell / search
        │            │
        │            ▼
        └──────── run_checks ◄── real commands, real output
                     │
        all tasks verified + checks green? ──yes──► completion + evidence
                     │no
                     └──► keep iterating (bounded) ──► blocked report
```

## What makes it different

- **Evidence-gated completion** — every task closes with recorded evidence;
  the job closes only when all nodes are verified *and* checks pass. No
  self-declared done-ness.
- **Honest blocked exits** — stuck or contradictory goals end with a precise
  report of what blocked and what would unblock, not an eternal loop and not
  a false completion.
- **Bounded by construction** — iteration caps per budget profile (`task`: 12,
  `repo`: 24); escalation before exhaustion, not after.
- **Repo-aware git discipline** — work happens on `agent/<task>` branches,
  the default branch is never committed to, nothing is pushed without
  operator instruction, and build churn is never committed.
- **Auto-discovered checks** — `npm test`, `make check`, or CI-derived check
  commands are found from the repo's own artifacts; no config ritual.
- **Workspace-confinement guard** — a first-party sandbox wrapper keeps the
  agent's file tools inside the target workspace.
- **Two surfaces** — CLI for direct use, HTTP (bearer-token, fail-closed) for
  driving it from other systems; sessions persist in sqlite.

## Quickstart

Requires **Node ≥ 22.19** and a [Gorombo Connect](https://connect.gorombo.com)
API key (the model endpoint's bearer token).

```bash
git clone https://github.com/dansasser/flue-coding-agent && cd flue-coding-agent
npm install
cp .env.example .env    # then fill in your keys (never commit .env)
```

Run it on a project (the goal goes in the message; the workspace via `--data`):

```bash
npm run agent -- -m "Fix the failing test in src/widget.ts" --data '{"workspace":"./my-project"}'
```

Or drive it over HTTP (the dev server runs on port 5173; the last path segment
is a conversation id you choose — reuse it to continue the same conversation):

```bash
npm run dev   # serves the HTTP surface alongside the UI

curl -X POST http://localhost:5173/agents/coding/my-task-1 \
  -H "Authorization: Bearer $CODE_AGENT_HTTP_TOKEN" \
  -H "content-type: application/json" \
  -d '{"kind":"user","body":"Fix the failing test in src/widget.ts"}'
```

The target workspace for HTTP runs is `CODE_AGENT_WORKSPACE` (default
`workspaces/default` under the repo).

The HTTP surface **fails closed**: with no `CODE_AGENT_HTTP_TOKEN` configured
it answers 503 before routing; requests without a matching bearer token get
401.

## Security model

**Enforced:** the workspace-confinement guard (file tools cannot escape the
target workspace), fail-closed HTTP auth, an allowlist for environment
variables passed to the model endpoint, and no secrets in the repo or its
history (credentials via environment only; secret-scanned pushes).

**Not enforced, by design:** shell commands are *not* confined — repo work
needs `npm` and `git`. This agent is a general tool for any computer; how
much isolation a run gets is the operator's choice per deployment (running
the agent itself inside a container or VM is one option). Symlink escapes
inside the workspace and checkless-directory edge cases are documented in
[doc/STATUS.md](doc/STATUS.md).

## Status

**Stage 3 of 4 built and acceptance-tested** — 56/56 validation tests, live
agent runs verified on Windows and Linux, acceptance evidence in
[`doc/acceptance-evidence.md`](doc/acceptance-evidence.md). Fleet
orchestration is future work (owner design). Full history and known
boundaries: [`doc/STATUS.md`](doc/STATUS.md).

## Docs

- [`doc/STATUS.md`](doc/STATUS.md) — milestone history, delivery record, known boundaries
- [`doc/acceptance-evidence.md`](doc/acceptance-evidence.md) — verified evidence for every acceptance item
- [`doc/decisions/`](doc/decisions/) — the four delivery decisions (D1–D5)
- [`AGENTS.md`](AGENTS.md) — operator guide for the agent itself
- `.env.example` — every environment variable, placeholders only

## Repo layout

```text
src/agents/       the coding agent (prompt, tool wiring, budget profiles)
src/tools/        goal-state task graph, check runner, git gate
src/shared/       confinement guard, http auth, env loader
scripts/          validation suite, run/read-state tooling
doc/              decisions, evidence, status
workspaces/       per-run workspaces (created at run time)
```

## Development

```bash
npm run check:types    # tsc --noEmit
npm run test:validation  # 56-test acceptance suite (Windows-safe file list)
npm run dev            # UI + HTTP surface
```

CI runs the same checks on Ubuntu and Windows.

## License

ISC © 2026 Dan Sasser — see [LICENSE](LICENSE).