# D4 Sandbox Strategy

- Decision ID: `d4-sandbox-strategy`
- Status: `resolved`
- Question: What execution environment does the agent get in v0.1?

## Decision

**Owner:** Dan Sasser (via chat, 2026-12-09).

**Choice:** Local sandbox — Flue's `local()` factory, scoped to a workspace
working directory.

## Alternatives considered

- Remote sandbox adapter (E2B / Daytona / Modal / Cloudflare) from the start.
- Virtual (in-memory) sandbox — rejected: real repo work needs a real filesystem.

## Criteria

- Real filesystem + shell for coding work.
- Simplicity for v0.1; remote adapters add provider dependencies.

## Evidence

- Dan Sasser, chat, 2026-12-09 ("Local").
- Flue sandboxes guide: `local()` has **no isolation by design** — real FS and real
  processes; suitable for dev tools / coding agents where the host is trusted or
  already isolated (container, dedicated VM). Do not use as an isolation boundary
  for untrusted requests or multiple tenants (observed).

## Consequences

- `useSandbox(local({ cwd: <workspace dir> }))`; workspace discovery injects the
  repo's AGENTS.md + directory listing at init.
- Deployment context must be trusted: ASUS1, a container, or a dedicated droplet.
  Never expose the HTTP surface to untrusted callers (D5 auth matters more because
  of this).
- Model shell env stays allowlisted; credentials only via explicit narrow tools.

## Revisit trigger

- First workload that is untrusted, multi-tenant, or touches production systems
  beyond the operator's own repos → evaluate a remote adapter or container-per-session.
