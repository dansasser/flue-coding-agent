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

## Amendment (2026-12-10) — first-party confinement guard

- **Owner direction (Dan, 2026-12-10):** no third-party sandbox adapter; keep
  `local()`; "make sure that we keep it as secure as we can" while still pointing
  at files / handing files / doing repo work.
- **What changed:** `local()` remains the sandbox. A first-party wrapper,
  `src/shared/guarded-sandbox.ts`, now enforces **workspace confinement at the
  sandbox fs layer** — every path-taking op (`readFile`/`writeFile`/`stat`/
  `readdir`/`exists`/`mkdir`/`rm`) resolves against the workspace root and is
  refused on escape. Wired via `guardSandboxFactory(local({ cwd: workspace }))`.
- **Why:** empirical probe (2026-12-10, Flue 2.3.1) confirmed vanilla `local()`
  does **not** confine — traversal, absolute-outside, parent listing, and exec
  escapes are all allowed; `cwd` is a default, not a boundary. The env allowlist,
  by contrast, **is** enforced (API keys never reach the model shell). The guard
  closes the fs gap without adding a provider dependency.
- **Honest residual gap (unchanged):** `exec`/`bash` is arbitrary-command by
  design and passes through unguarded — command-string inspection would be
  fragile false security. This agent is a general tool that runs on any computer
  the operator chooses — it is not tied to one machine or product; if a given run
  wants stronger isolation, that is an operator choice made per deployment (e.g.
  container/VM). This amendment
  tightens file-tool confinement; it does **not** turn `local()` into an isolation
  boundary. The revisit trigger above still stands.
- **Platform note:** the guard uses Node's `path` module, so it is
  `path.posix` on Linux/WSL and `path.win32` on Windows — identical enforcement
  semantics, no Windows-specific code. Covered by `scripts/test-guarded-sandbox.ts`.
