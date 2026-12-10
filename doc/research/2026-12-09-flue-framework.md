# Flue Framework — Research Notes

Date: 2026-12-09 · Sources: flueframework.com official docs (why-flue, getting-started,
building-agents, agent-hooks, tools, skills, subagents, sandboxes, models, durability,
agent-behavior), github.com/withastro/flue, github.com/astropods/ada (case study).

## What Flue is

- Open agent framework from the Astro creators (`withastro/flue`). TypeScript,
  React-like hooks API. Flue 2.0 is the first stable release.
- Built on **Pi** (pi.dev), the open agent harness behind OpenClaw. Flue integrates the
  full harness (tools, skills, instructions, sandbox) into every agent — "harness-first",
  not an SDK.
- Design principles: harness-first, dynamic (agents are programs, not config objects),
  durable, open (models/sandboxes/hosting — no lock-in), built to scale.
- Flue 2.0 ships: 16 built-in hooks, custom hooks, `flue run` CLI, Vite-based builds,
  built-in stateless MCP mounting.

## Core model

### Agent functions
- An agent is a JS function returning its system-prompt instructions.
- **Re-renders on every turn** — instructions are rebuilt from current state each model
  call (React-component analogy is intentional).
- Every agent instance has an **id** (conversation key). Interfaces: `flue run --id`,
  HTTP `POST /agents/:name/:id`, `dispatch(Agent, {id, message})`, or standalone
  `start()`/`init()` scripts (cron, CI, tests).
- Register with the `'use agent'` directive; every exported capitalized function becomes
  a registered agent. Pin durable identity with `AgentName.agentName = '...'` (best
  practice — avoids DB migration on rename).
- Caution from docs: interpolating dynamic data (e.g. timestamps) into instructions
  busts the provider prompt cache → higher inference cost.

### Hooks (capabilities)
| Hook | Purpose |
|---|---|
| `useModel` | LLM selection (required, exactly once per render) |
| `useSandbox` | filesystem + shell environment (at most one) |
| `useTool` | mount application-code tools (`defineTool`) |
| `useMcpConnection` | mount MCP server tools |
| `useSkill` | mount SKILL.md expertise (progressive disclosure) |
| `useSubagent` | mount named delegates (`task` tool) |
| `usePersistentState` | durable JSON state across the conversation |
| `useAgentStart/Finish`, `useResponseStart/Finish` | lifecycle events |
| `useDataWriter` | stream structured data to client UI |
| `useInstruction`, `useDelivery`, `useInitialData` | prompt fragments / inbound context |

- **Conditional hooks are the key dynamic capability**: tools/skills/subagents/sandboxes
  mount and unmount per render based on persistent state. Flue narrates roster changes
  to the model via `resources`/`environment` signals. Unmounted tool = uncallable
  (stronger than "don't use this tool" instructions).
- Caveat: changing the tool set rewrites the provider tools array → invalidates prompt
  cache. Gate on state that changes rarely. Exception: tools unlocked by a completed
  tool call survive cache on current Anthropic models (except Haiku).
- Custom hooks = reusable capability bundles (`useGitHub()` etc.).

## Built-in coding toolset (with a sandbox attached)

`read`, `write`, `edit`, `bash`, `grep`, `glob`. Framework adds `task` (subagents),
`activate_skill`, `read_skill_resource`. Reserved names — custom tools can't take them.

Runtime-enforced limits (Agent Behavior reference):
- `read`: 2000 lines / 50 KB head-truncated, continuation marker, offset/limit paging
- `bash`: last 2000 lines / 50 KB (tail-truncated), exit code appended, timeout → exit 124
- `grep`: 100 matches, 500 chars/line (rg when available, else grep -E)
- `glob`: 1000 paths
- Delegation depth cap: **4** (`task` chains incl. harness invocations)
- `edit`: exact-text, must match exactly one region unless replaceAll; per-path lock
  serializes same-file mutations (bash concurrency is NOT synchronized)

## Sandboxes

- **No sandbox = no file/shell tools, no workspace context.** `useSandbox()` is what
  adds them.
- **Virtual sandbox**: in-memory FS + emulated bash (just-bash engine), isolated from
  host, ephemeral, network opt-in. Good for scratch data work.
- **`local()`** (Node target): real filesystem + real processes, **no isolation by
  design** — for dev tools, CI, coding agents on a trusted host/container/VM. Do NOT
  use as an isolation boundary for untrusted requests or multi-tenant.
  - Model shell gets only an allowlist of env vars (PATH, HOME, …); **API keys/tokens
    never pass through** unless explicitly opted in via `env` option. Prefer narrow
    app tools for privileged actions over handing the shell credentials.
  - **Verified empirically 2026-12-10** (Flue 2.3.1, probe in `scripts/`):
    - `local()` options are exactly `{ cwd?, env? }` (type-level); `cwd` is a
      **default, not a boundary**. Vanilla `local()` does NOT confine the file
      tools: traversal reads/writes, absolute paths outside the workspace, parent
      listings, and `exec` escapes are all **allowed**.
    - The env allowlist **is** real enforcement: the model's shell saw ~16
      allowlisted vars (PATH, HOME, …); `GOROMBO_CONNECT_API_KEY` and a dummy
      secret never reached it.
    - `virtual` sandbox is host-isolated but ephemeral/emulated (no real
      node/npm — cannot run repo toolchains). Network opt-in.
    - **Mitigation shipped**: `src/shared/guarded-sandbox.ts` wraps the factory
      and enforces workspace confinement at the sandbox fs layer (every
      path-taking op resolves against the root; escapes are refused). `exec`
      is not confined — that is inherent to giving the agent a shell; this
      agent runs on any computer the operator chooses, and stronger isolation
      (container/VM) is a per-deployment operator choice, not a property of the
      agent. Covered by
      `scripts/test-guarded-sandbox.ts` (9 tests, incl. a differential baseline
      proving vanilla `local()` does not confine).
- **Remote adapters**: E2B, Daytona, Modal, Cloudflare Sandbox/Computer (`flue add
  sandbox <provider>`). Adapters are thin; factory receives the agent instance id →
  per-conversation durable workspaces. Cancellation: `local()` really kills; most
  remote SDKs just abandon the command.
- Workspace discovery at init: cwd path, directory listing, **AGENTS.md contents**,
  `.agents/skills/` workspace skills. System prompt is then **frozen** until the next
  compaction re-baselines it.
- Subagents share the parent's environment (same filesystem); handoff via files.

## Tools (defineTool)

- `name`, `description` (the model's only documentation — vague descriptions are the
  top cause of misuse), `input` (Valibot schema, validated before `run`), `run`.
- Return envelope `{ output?, terminate? }`; bare string = shorthand. Throws become
  visible tool errors the model can react to — throw rather than swallow.
- Context: `signal` (abort), `log` (progress, model never sees), `toolCallId`.
- **Harness tools** (`harness: true`): reach `harness.sandbox` (stage files, no
  conversation record) and `harness.prompt(...)` (scratch model conversation with
  optional Valibot-validated `result` schema). Count against delegation depth.
- **Durable tools** (`durable: true`): `step.do(name, fn)` — exactly-once-recorded,
  at-least-once-executed; recovery replays completed steps. Names deterministic;
  values small JSON; steps individually idempotent.
- **Bounded tools**: `timeoutMs` per call → ToolTimeoutError surfaced to model.
- **Approval gates** (documented pattern, no built-in API): tool records args in
  persistent state + `terminate: true`; decision arrives later as a signal dispatched
  through an authenticated app route; `useAgentStart` executes stored args on approval.
  Make `execute` idempotent (approvalId as idempotency key). Never make a tool's `run`
  wait for a person.
- **Access protection**: model selects values, application code selects boundaries
  (customer id from validated signal attributes via `useDelivery()`, not model input).
- MCP: `useMcpConnection` mounts `mcp__<server>__<tool>` entries.

## Skills

- Open **Agent Skills** format (agentskills.io) — portable across harnesses.
- `SKILL.md` = frontmatter (name, description) + instructions body + supporting files.
- **Progressive disclosure**: only name+description in system prompt (one catalog
  line); full instructions load via `activate_skill` tool result → system prompt and
  cached prefix survive activation.
- Import SKILL.md by module specifier (static imports only); `defineSkill` for inline.
- Packaging refuses secrets (.env, keys, symlinks) — hard errors.
- **Workspace skills**: `<cwd>/.agents/skills/` auto-discovered when a sandbox is
  attached; read from disk at activation (mid-session edits picked up). Malformed =
  skipped with warning; name collision with declared skill = error.
- `allowed-tools` frontmatter is accepted but NOT enforced — enforce in tools/gates.

## Subagents

- `useSubagent({name, description, agent})` — delegate functions are NOT registered
  agents (keep unexported in `'use agent'` modules).
- `task` tool: child runs in fresh context, inherits parent's **environment** (sandbox,
  workspace, model+thinking unless overridden) but NOT conversation, instructions,
  tools, skills, state, or initialData. Only the child's final message returns.
- **The task prompt is the entire briefing** — parent instructions must direct
  self-contained prompts. Tasks parallelize within a tool batch.
- Good for: exploratory work that would flood parent context (research, codebase
  exploration, log analysis); phases needing different tools; parallel independent
  work; cheaper models for classification steps.
- `GeneralSubagent` (reserved name `flue-general`): empty delegate, everything from the
  prompt. Opt-in.
- `defineSubagent()` for delegates shared across agents; per-mount overrides spread.
- Inside a delegate render: `usePersistentState`, `useSandbox`, `useModel`,
  `useDataWriter`, event hooks all throw.

## Models

- Specifier strings `provider/model` (provider may contain slashes: `openrouter/x/y`).
  Built-in set = all Pi providers: anthropic, openai, google, bedrock, vertex, groq,
  mistral, xai, deepseek, cerebras, together, fireworks, openrouter, …
- `useModel(spec, { thinkingLevel, compaction })`. thinkingLevel: off…max, default
  medium. Only reaches wire for reasoning-capable catalog models.
- **Model escalation pattern**: compute specifier from persistent state
  (`escalated ? opus : haiku`). Model/thinking/compaction are **submission-scoped** —
  changes take effect on the NEXT submission, not mid-run.
- **Compaction**: triggers when used tokens > window − reserve (model-aware, capped
  20k); keeps most recent 8k tokens verbatim by default. Tunable
  (`reserveTokens`, `keepRecentTokens`, `model` for cheaper summarizer).
  `compaction: false` disables threshold compaction only (overflow recovery +
  `harness.compact()` still work).
- Credentials from environment (`.env` locally; process env / Worker secrets deployed).
  Agent code never handles keys.
- **Custom providers**: `setProvider(createProvider({...}))` at module top level —
  any OpenAI/Anthropic-compatible endpoint, incl. **local Ollama** (worked example in
  docs) and gateways/proxies (re-register under a built-in id, keep catalog metadata).
  `flue run` loads only the agent module, not app.ts — put registrations in the agent
  module if it must work under `flue run`.
- Cloudflare target: `cloudflare/...` = Workers AI via AI Gateway, no API key.

## Durability (the accepted-work contract)

- Every input is admitted as a **submission**, recorded durably BEFORE model work.
  Contract: every accepted submission reaches exactly one terminal outcome —
  `completed`, `failed`, or `aborted` — regardless of crashes.
- Per-conversation durable queue, one submission at a time; busy-arrival messages join
  the live response at the next turn boundary or queue. Nothing dropped.
- **Recovery** works only from durable evidence: converge stream (close partial output
  as aborted), then classify: never-persisted → requeue; completed response → settle;
  partial text → tell model it was interrupted and continue; unresolved tool calls →
  repair batch (recorded results preserved, unresolved ordinary calls NOT re-executed —
  unknown-outcome error to model); transient provider error → retry w/ backoff;
  context overflow → compact + retry; abort intent → settle aborted.
- Defaults: **10 attempts, 1 hour** per submission; override via `Agent.durability =
  { maxAttempts, timeoutMs }` static (applied outside agent render, survives crashes
  in render). Timeout enforced preemptively (abort signal at deadline).
- Discipline: **at-least-once execution over exactly-once recording**. Event-hook
  callbacks are at-least-once → guard external effects with persistent state or
  idempotency keys.
- Delegated tasks: child sessions have their own durable streams; recovery resumes
  children (recursively) rather than marking interrupted. Child runs under parent's
  budget. Removed delegate → that call settles with error.
- **Not durable**: sandbox files (virtual sandbox ephemeral by design — durable
  workspace = separate sandbox-adapter choice keyed on instance id); in-flight local
  promises (persist the DispatchReceipt to re-attach); arbitrary TS code outside the
  agent; external side effects (design them idempotent, key on toolCallId/step names).
- Node target: lease-based coordinator, startup reconciliation + periodic lease scans;
  recovery only as durable as the database (sqlite/postgres adapters); **one live owner
  per conversation** — multi-replica must route conversations to one owner.
- Cloudflare target: conversation = Durable Object with SQLite; structural ownership;
  wake-driven recovery + self-renewing wake schedule.

## Ada — production coding agent on Flue (case study)

Why they left Claude Agent SDK (`claude -p` child process + stream-json parsing):
1. **Closed-by-default toolset** — Flue mounts exactly what the render declares; the
   deny-list pattern is gone.
2. **Dynamic render = real capabilities** — "turn code review off" genuinely unmounts
   the delegate next render (usePersistentState + conditional useSubagent).
3. **Lifecycle seams** — `useAgentFinish` runs at every would-stop point and can send
   the model back to work; security gates ("changed a route, touched no test",
   "credential in this diff") have no clean child-process-stdout equivalent.
4. **Typed event union** replaced unversioned stream-json wire contract.
5. **Sandbox is an interface** — 9 methods to restore out-of-process execution; agent
   loop/gates untouched.
6. **Model credential never reaches a child process** (in-process loop).
7. **Durable instances** — framework-owned history keyed by instance id (no resume-id
   map).
8. **Ecosystem** — `@flue/opentelemetry`, `@flue/postgres` removed ~440 lines of
   hand-written instrumentation + a persistence adapter.

Honest tradeoff they state: Claude Code's harness is heavily tuned (system prompt, tool
descriptions, compaction, sub-agent patterns); Flue hands you primitives, so **coding
loop quality becomes your problem**. Their security layers, reviewer, and
repo-conventions injection are "the beginning of paying it." If output quality
regresses, look there first.

Ada architecture notes: in-process agent loop, event stream re-emitted as AG-UI events
over SSE; multi-turn durable in Postgres; isolated execution in secret-less sandbox
container; GitHub per-user OAuth; secure-by-default enforcement; OTel tracing.

## Ecosystem / deployment

- Targets: Node.js (`@flue/runtime/node`, local() sandbox, sqlite/postgres db),
  Cloudflare (Workers/Durable Objects), also runnable in GitHub Actions / GitLab CI.
- Channels: Slack, Teams, Discord, GitHub ingress; application-owned outbound.
- Client: `@flue/react` (`useFlueAgent`), Flue Agent SDK (`send/wait/observe/history`).
- Observability: `@flue/opentelemetry`; structured conversation events.
- CLI: `flue init`, `flue run <agent.ts> --id --message`, `flue add sandbox <provider>`.
- Prereqs: Node ≥ 22.19.0; provider API keys (.env).

## Implications for OUR coding agent

1. `useSandbox(local({cwd}))` on a trusted host/container is the natural coding-agent
   base — read/write/edit/bash/grep/glob come free, tuned truncation limits included.
2. AGENTS.md in the target repo is the conventions channel (injected at init) — keep
   it short (best-practices research agrees).
3. Durability + submission queue are solved — a long coding session survives restarts
   if we pick a durable db adapter (sqlite for local, postgres for service).
4. Compaction defaults are sane; tune `keepRecentTokens` up for code work, possibly
   cheaper summarizer model.
5. Subagents = context control: exploratory research/codebase scanning in delegates,
   final answers only in parent. Depth cap 4.
6. Skills in agentskills.io format = portable expertise; workspace skills let the
   target repo carry its own conventions for any agent working in it.
7. Custom provider registration means we can run against local models (Ollama) or a
   gateway — relevant if we want Gorombo-controlled inference.
8. The Ada tradeoff is the core risk to plan for: harness quality (system prompt,
   tool descriptions, edit-validation gates, security sensors) is on us. Best-practices
   research (separate note) says where to invest.
