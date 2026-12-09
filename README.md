# flue-coding-agent

A coding agent built on the **Flue framework** (withastro/flue) — the open TypeScript
agent framework from the creators of Astro.

## Status

**Research / specification phase.** No product code yet.

- `docs/research/` — research notes (Flue framework, coding-agent harness best practices)
- `docs/OPEN-QUESTIONS.md` — decisions needed before build starts
- Lifecycle tracking via the Graph Development skill (see `docs/` once scaffolded)

## Key references

- Flue docs: https://flueframework.com/docs/guide/getting-started/
- Flue GitHub: https://github.com/withastro/flue
- Pi (the harness Flue builds on): https://pi.dev
- Ada — a production coding agent built on Flue 2.0: https://github.com/astropods/ada

## Repo layout (planned)

```
src/agents/       # Flue agent functions ('use agent')
src/tools/        # custom defineTool modules
src/skills/       # SKILL.md expertise packages
src/sandboxes/    # sandbox adapters (if remote)
docs/             # research notes, specs, open questions
```
