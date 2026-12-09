# Coding-Agent Harness Best Practices — Research Notes

Date: 2026-12-09 · Sources (web search, 2026): Addy Osmani "Agent Harness Engineering";
arXiv 2603.05344 "Building Effective AI Coding Agents for the Terminal"; Vercel Academy
"Build Your Own AI Coding Agent Harness"; arXiv 2609.00006 "Harness Engineering:
Eleven Systems"; Martin Fowler "Harness engineering for coding agent users"; Adam Moore
"Agent Harnesses for Coding: What Actually Matters"; HumanLayer "Skill Issue";
Arize "The Harness Report".

## The consensus frame

A harness owns the full agent loop (observe → decide → act → observe), governs context
deliberately, defines tool contracts, enforces safety boundaries **in code not prompts**,
maintains durability, and emits observable structured events. If any area is weak, the
friction gets blamed on the model.

### Martin Fowler's control taxonomy (the cleanest mental model)
- **Guides (feedforward)** vs **Sensors (feedback)**: anticipate good output vs detect
  and enable self-correction after the fact. You need both — feedback-only agents repeat
  mistakes; feedforward-only agents never learn whether rules worked.
- **Computational** (tests, linters, type checks — fast, deterministic, run every
  change) vs **Inferential** (LLM-as-judge, AI review — slower, semantic).
- Examples: AGENTS.md/skills = feedforward-inferential; pre-commit structural tests =
  feedback-computational; review instructions = feedback-inferential.
- **Steering loop**: when an issue happens multiple times, improve the harness
  (guides/sensors) so it stops happening. Agents can help write the controls.

## Context engineering (the scarce resource)

**Context rot** is real and measured (Chroma: 18 models degrade as context length
grows, steeper with low semantic similarity). Techniques that recur across sources:

1. **Compaction** — summarize/offload older context when the window fills. (Flue has
   this built in; tune reserve/keep-recent.)
2. **Tool-output bounding + offloading** — cap every tool's output; keep head/tail,
   offload full output to filesystem for on-demand re-read. (Flue's truncation limits
   implement this; `pruneMessages`-style pruning of stale tool results per Vercel.)
3. **Progressive disclosure** — skills load instructions only when the task matches;
   don't mount every tool/MCP at startup. (Flue skills + conditional tools.)
4. **Full context resets** — for very long jobs, compaction alone isn't enough; tear
   down and rebuild the session from a compact hand-off brief (Anthropic's practice;
   "like onboarding a new engineer").
5. **Turn snapshots** — each turn starts from a stable snapshot of runtime state
   (model, tools, prompt, permissions, messages); mid-turn changes affect only future
   turns. (Flue's submission-scoped model reads + frozen system prompt implement this.)
6. **Avoid dynamic data in the system prompt** — busts prompt caching (cost). Flue
   docs say this explicitly.

## AGENTS.md / system prompt

- Highest-leverage config point: lands in the system prompt every turn. Conventions
  only: package manager, test framework, formatting, forbidden areas, logging rules.
- **Keep it short** (HumanLayer: under 60 lines). Every line competes for attention.
- **Earn each line** — trace to a specific past failure or hard constraint. "Ratchet;
  don't brainstorm."
- ETH Zurich study (138 agentfiles): LLM-generated ones **hurt** performance (+20%
  cost); human-written helped ~4%; agents spent 14–22% more reasoning tokens on them.
  Codebase overviews/directory listings didn't help at all — agents discover structure
  themselves. → Hand-craft, keep minimal, no auto-generated boilerplate.
- arXiv 2603.05344: system prompt is the primary behavioral-control instrument; avoid
  monolithic prompts with irrelevant sections (dilution + wasted budget). Modular,
  task-relevant composition.
- Arize: "the system prompt is not a string — it is a pipeline": static scaffold +
  dynamic per-project boundary; discovery walks ancestor dirs.

## Tools

- **10 focused tools outperform 50 overlapping ones** — the model holds the menu in
  its head; every tool description spends context every request.
- Tool descriptions are the model's only documentation AND a prompt-injection surface:
  never connect an MCP server you don't trust; its descriptions are trusted text.
- If an MCP server duplicates a well-represented CLI (GitHub, Docker, databases),
  **just use the CLI** — models know it from training, and it composes with grep/jq.
- MCP tool search (Anthropic experimental) exists precisely because too many MCP tools
  push agents into the "dumb zone". Turn off servers you're not using.
- Edits as **proposals with host validation**: read-before-write enforcement, content
  hashing for staleness, normalization, safety guards. "The model proposes; the harness
  validates and records." (Flue's per-path edit lock + exact-match edit is part of
  this; the read-before-write discipline must come from our prompt/gates.)

## Hooks as the enforcement layer

- Hooks = "I told the agent to do X" → "the system enforces X". Run at lifecycle
  points: before tool call, after file edit, before commit, session start.
- What belongs there: typecheck/lint/test after every edit (surface failures back);
  block destructive bash (`rm -rf`, `git push --force`, `DROP TABLE`); require approval
  before PR/push-to-main; auto-format on write.
- **"Success is silent, failures are verbose"** — pass = agent hears nothing; fail =
  error text injected for self-correction. Cheap in the common case, actionable always.
- Flue equivalents: `useAgentFinish` (would-stop gate — Ada uses it for security
  checks), event hooks, conditional tools, approval-gate pattern.

## Subagents = context control (not personas)

- "Frontend engineer / backend engineer / data analyst" subagents **don't work**.
- What works: encapsulate a whole session's worth of context-heavy work (research,
  exploration, implementation chunks) so the parent sees only the prompt + final
  result. Keeps the primary thread in the "smart zone".
- Matches Flue's design exactly: fresh context, environment inheritance, final message
  only, parallel tasks.

## Modes / profiles

- Plan vs execute is an **orchestration state machine**, not a UI toggle: different
  tool availability, final-answer contracts, approval gates, handoff logic.
- Agent profiles beat one giant prompt: planning profile can deny edit tools at the
  registry level. Enforcement > prompt text.
- Flue mapping: conditional hooks per phase + persistent state phase machine;
  separate registered agents per mode if interfaces differ.

## Durability & recovery

- Design around **durable artifacts** (session logs, plans on disk, checkpoints, turn
  records) so recovery is possible after crashes/timeouts; mark unfinished work
  clearly instead of pretending clean completion. (Flue's submission/attempt model.)
- External side effects must be idempotent and keyed on stable ids.

## Observability

- Structured events for tool activity, proposals, state changes, errors; clean
  deterministic session log. "If neither user nor builder can see what the agent is
  doing, trust and iteration collapse." (Flue: conversation events + OTel package.)

## Synthesis — what this means for our Flue coding agent

Investment priority, highest leverage first:

1. **System prompt discipline**: short role + conventions; AGENTS.md in target repos
   hand-crafted and <60 lines; no dynamic data in prompt; skills for everything else
   (progressive disclosure).
2. **Computational sensors on every edit**: typecheck/lint/test hooks via
   `useAgentFinish`-style gates + a `useAgentFinish` "would-stop" review gate; success
   silent, failures verbose.
3. **Safety gates in code**: destructive-bash blocklist at the tool layer, approval
   gate for push/deploy (Flue's documented pattern), narrow env allowlists, no
   credentials in the model shell.
4. **Context governance**: rely on Flue compaction, tune keepRecentTokens for code;
   bound all custom tool outputs; delegate exploration to subagents; consider
   hand-off-brief resets for very long tasks.
5. **Edit validation**: read-before-write enforced in prompt + gates; rely on Flue's
   atomic exact-match edit; add staleness checks for generated files.
6. **Observability from day one**: OTel + structured events; durable db (sqlite local,
   postgres service) so sessions survive restarts.
7. **Honest expectation** (Ada's lesson): the model+framework give you primitives;
   coding-loop quality (prompt, tool descriptions, gates, reviewer) is the product we
   must iterate on via the steering loop.
