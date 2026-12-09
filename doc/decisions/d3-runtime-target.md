# D3 Runtime Target

- Decision ID: `d3-runtime-target`
- Status: `resolved`
- Question: Which Flue deployment target for v0.1?

## Decision

**Owner:** Dan Sasser (via chat, 2026-12-09).

**Choice:** Node.js target.

## Alternatives considered

- Cloudflare Workers (Durable Objects, Workers AI gateway).

## Criteria

- `local()` sandbox availability (Node target only) — required by D4.
- sqlite durability fits single-operator v0.1.
- Matches existing DigitalOcean droplet deployment practice.

## Evidence

- Dan Sasser, chat, 2026-12-09 ("Node").
- Flue docs: Node target guide, durability guide (observed).

## Consequences

- Lease-based recovery model; one live owner per conversation.
- `@flue/runtime/node` entry points (`local()`, `sqlite()`).
- Deployable locally (ASUS1) or on a DO droplet.

## Revisit trigger

- If the agent becomes a multi-replica hosted service (conversation routing needed)
  or Cloudflare-specific features become desirable.
