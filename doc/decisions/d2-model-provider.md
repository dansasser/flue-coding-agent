# D2 Model Provider

- Decision ID: `d2-model-provider`
- Status: `resolved`
- Question: Which model/provider powers the agent and whose credentials?

## Decision

**Owner:** Dan Sasser (via chat, 2026-12-09).

**Choice:** Gorombo Connect — `connect.gorombo.com`, model `qwen4-35b-a3b-512k`
(Qwen 4, 512K context) on the `/qwen/v1/chat/completions` route, wired into Flue as
a custom OpenAI-compatible provider.

## Alternatives considered

- Direct Anthropic API (Flue docs' default examples).
- Local Ollama models via custom provider.
- Gorombo Connect vision route (`/vision/v1/...`, 256K) — smaller context, vision
  focus.

## Criteria

- Dan's infrastructure choice (Connect is the company inference gateway).
- 512K context for large-repo work.
- Flue compatibility: OpenAI-style chat completions, streaming, tool calls.

## Evidence (verified 2026-12-09, probes against live route)

- Non-streaming chat completion: **OK** (`model` echoed as
  `qwen4-35b-a3b-512k-test` — test-deployment alias of the requested id).
- Streaming (`stream: true`): **OK** — standard OpenAI SSE
  (`data: {"choices":[{"delta":...}]}`).
- Tool calling: **OK** — model returned `tool_calls` with correct name and JSON
  arguments for a function schema.
- Auth: bearer token; the local key-file location is documented in the
  `gorombo-connect` skill (kept out of this public repo). The value never enters
  the repo, prompts, or logs — reference via `.env` / secret at implementation.
- Route + model documented in the `gorombo-connect` skill.

## Consequences

- Architecture uses Flue custom-provider registration (`setProvider(createProvider(
  {...}))`, `openAICompletionsApi()`) pointed at `https://connect.gorombo.com/qwen`
  with the 512K model id.
- Billing/usage rides on Connect (Dan's infrastructure) — no separate vendor key
  for v0.1.
- Implementation spike required: confirm Flue's provider metadata (contextWindow,
  reasoning flags) match the deployment; the `-test` alias echo should be noted in
  provider config.

## Revisit trigger

- If 512K context or tool-call quality is insufficient for repo-level jobs, or if
  Connect route/model changes — compare Anthropic or the vision route before
  switching (per Connect skill: pick models together when uncertain).
