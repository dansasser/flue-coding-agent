# D5 User Interface

- Decision ID: `d5-user-interface`
- Status: `resolved`
- Question: How does the operator talk to the agent in v0.1?

## Decision

**Owner:** Dan Sasser (via chat, 2026-12-09).

**Choice:** CLI + HTTP with session management using sqlite.

## Alternatives considered

- CLI only.
- Channel integrations (Slack/GitHub/Teams) in v0.1.

## Criteria

- CLI for direct tasking (`flue run`) and scripting.
- HTTP for persistent sessions other tools/crew can drive.
- sqlite session management = durable conversations keyed by session id (Flue's
  native model).

## Evidence

- Dan Sasser, chat, 2026-12-09 ("CLI http with session management using sqlite").
- Flue docs: `flue run` CLI, `createAgentRouter` HTTP mount, sqlite db adapter
  (observed).

## Consequences

- Conversations persist across CLI invocations via `--id` and across HTTP sessions
  via the conversation id; sqlite file is the durable store.
- HTTP mount must be protected by operator auth (token) — the `local()` sandbox is
  not an isolation boundary (D4 consequence).
- Channel integrations deferred; Flue channels remain a later option.

## Implementation note (2026-12-10) — HTTP operator auth: DONE

- **Bearer-token middleware** (`src/shared/http-auth.ts`, wired in `src/app.ts`):
  every request must carry `Authorization: Bearer <CODE_AGENT_HTTP_TOKEN>`.
  Timing-safe comparison; **fail closed** — with no token configured the server
  answers 503 before routing, so a misconfigured server never exposes the agent.
- **Token handling**: `CODE_AGENT_HTTP_TOKEN` lives in `.env` (gitignored;
  placeholder documented in `.env.example`). Generated with
  `crypto.randomBytes(32).toString('base64url')`; never committed, never logged.
- **Env plumbing**: the flue vite plugin injects `.env` into `process.env` for
  the dev server ("Loaded N variables"); a small dependency-free loader
  (`src/shared/load-env.ts`, dotenv semantics — real env wins) runs at app-module
  scope so the served app is self-sufficient in any context.
- **Verified live** (2026-12-10): no token → 401, wrong token → 401, correct
  token → passes auth and reaches the router. Unit: 5 middleware tests +
  3 loader tests (`scripts/test-http-auth.ts`, `scripts/test-load-env.ts`).

## Revisit trigger

- If crew members (Ollie, Codex) or external services need to drive the agent,
  evaluate Flue channels (GitHub first for coding work) or an MCP-style surface.
