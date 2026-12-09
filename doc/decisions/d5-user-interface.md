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

## Revisit trigger

- If crew members (Ollie, Codex) or external services need to drive the agent,
  evaluate Flue channels (GitHub first for coding work) or an MCP-style surface.
