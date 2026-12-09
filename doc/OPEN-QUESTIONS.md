# Open Questions — flue-coding-agent

Decisions needed before build starts. Recommendations marked (R).

## Product scope

1. **What is the coding agent FOR?** Internal Gorombo tooling (e.g. maintaining
   customer droplets / Ollie config), a product, or an experiment?
   (R: start as an internal tool — dogfood it on our own repos.)
2. **v0.1 scope**: single-repo task executor ("fix this issue, open a PR") vs
   interactive session agent (chat-driven, multi-turn)?
   (R: interactive session agent first — Flue's conversation model fits; task
   execution is a mode on top.)

## Model & inference

3. **Primary model/provider?** Anthropic API (docs' examples assume it), or route
   through a gateway / local models via Flue custom providers (Ollama example works)?
   (R: Anthropic first for quality; design the model choice behind a persistent-state
   escalation pattern so it's swappable.)
4. **Whose API key / billing?** (R: Dan's Anthropic key for dev; decide product
   billing later — not a v0.1 concern.)

## Runtime & hosting

5. **Target**: Node.js locally/on a DO droplet, or Cloudflare?
   (R: Node target — matches `local()` sandbox, sqlite durability, and DO droplet
   deployment we already use.)
6. **Sandbox**: `local()` on a trusted host (no isolation) vs container vs remote
   (E2B/Daytona)?
   (R: v0.1 = `local()` with `cwd` scoped to a workspace dir, run inside a container
   or dedicated droplet if it touches anything real. Remote adapter later if needed.)
7. **Database**: sqlite (local file) vs postgres?
   (R: sqlite for v0.1; postgres adapter exists (`@flue/postgres`) when it becomes a
   service.)

## Interface

8. **How do users talk to it?** CLI (`flue run`), HTTP, Slack/Teams/GitHub channel,
   web chat?
   (R: CLI + HTTP first; GitHub channel is the natural later step for a coding agent.)

## Repo & process

9. **Repo name/location**: created locally at `C:\Users\sasse\flue-coding-agent`.
   Push to GitHub (dansasser)? Private or public?
10. **Graph Development**: lifecycle graph scaffolded in-repo for research→spec→build
    tracking (Windows runtime via WSL). Confirm this is the intended use.
