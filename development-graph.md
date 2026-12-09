<!-- development-graph-sha256: 3f22dc3dbdc30d0bbf2b8a8124b9286836e72e065238a96702f46d6da9388700 -->
<!-- Generated from canonical JSON. Do not edit by hand. -->
# Flue Coding Agent

Coordinate and verify flue coding agent for the flue-coding-agent project.

## Graph metadata

| Field | Value |
|---|---|
| Graph ID | `flue-coding-agent` |
| Graph version | `3` |
| Schema version | `1` |
| Status | `draft` |
| Project | flue-coding-agent |
| Project root | `.` |
| Context version | `local:research-2026-12-09` |
| Templates | specification-to-delivery |
| Entry nodes | capture-project-context |
| Terminal nodes | finish |
| Canonical checksum | `3f22dc3dbdc30d0bbf2b8a8124b9286836e72e065238a96702f46d6da9388700` |

## Flow

```mermaid
flowchart TD
    n_capture_project_context[["Capture Project Context\\n(operation / planned)"]]
    n_define_product_and_scope["Define Product And Scope\\n(work / planned)"]
    n_define_constraints_and_risks["Define Constraints And Risks\\n(work / planned)"]
    n_define_architecture_and_interfaces["Define Architecture And Interfaces\\n(work / planned)"]
    n_define_acceptance_contract["Define Acceptance Contract\\n(work / planned)"]
    n_inventory_open_decisions["Inventory Open Decisions\\n(work / planned)"]
    n_verify_specification_set(["Verify Specification Set\\n(verification / planned)"])
    n_approve_specification{{"Approve Specification\\n(human_gate / planned)"}}
    n_implement["Implement\\n(work / planned)"]
    n_verify_delivery(["Verify Delivery\\n(verification / planned)"])
    n_finish["Finish\\n(work / planned)"]
    n_resolve_d1_product_scope{"D1 Product Scope\\n(decision / needs_human)"}
    n_resolve_d2_model_provider{"D2 Model Provider\\n(decision / needs_human)"}
    n_resolve_d3_runtime_target{"D3 Runtime Target\\n(decision / needs_human)"}
    n_resolve_d4_sandbox_strategy{"D4 Sandbox Strategy\\n(decision / needs_human)"}
    n_resolve_d5_user_interface{"D5 User Interface\\n(decision / needs_human)"}
    n_capture_project_context -- "consumes" --> n_define_product_and_scope
    n_capture_project_context -- "consumes" --> n_define_constraints_and_risks
    n_define_product_and_scope -- "consumes" --> n_define_architecture_and_interfaces
    n_define_constraints_and_risks -- "consumes" --> n_define_architecture_and_interfaces
    n_define_product_and_scope -- "consumes" --> n_define_acceptance_contract
    n_define_constraints_and_risks -- "consumes" --> n_define_acceptance_contract
    n_define_architecture_and_interfaces -- "consumes" --> n_inventory_open_decisions
    n_define_acceptance_contract -- "consumes" --> n_inventory_open_decisions
    n_define_product_and_scope -- "consumes" --> n_verify_specification_set
    n_define_constraints_and_risks -- "consumes" --> n_verify_specification_set
    n_define_architecture_and_interfaces -- "consumes" --> n_verify_specification_set
    n_define_acceptance_contract -- "consumes" --> n_verify_specification_set
    n_inventory_open_decisions -- "consumes" --> n_verify_specification_set
    n_verify_specification_set -- "consumes" --> n_approve_specification
    n_approve_specification -- "consumes" --> n_implement
    n_define_product_and_scope -- "consumes" --> n_implement
    n_define_constraints_and_risks -- "consumes" --> n_implement
    n_define_architecture_and_interfaces -- "consumes" --> n_implement
    n_define_acceptance_contract -- "consumes" --> n_implement
    n_inventory_open_decisions -- "consumes" --> n_implement
    n_implement -- "consumes" --> n_verify_delivery
    n_verify_delivery -- "consumes" --> n_finish
    n_approve_specification -- "approves" --> n_implement
    n_verify_specification_set -. "feedback <= 2" .-> n_inventory_open_decisions
    n_verify_delivery -. "feedback <= 2" .-> n_implement
    n_inventory_open_decisions -- "consumes" --> n_resolve_d1_product_scope
    n_resolve_d1_product_scope -- "consumes" --> n_implement
    n_inventory_open_decisions -- "consumes" --> n_resolve_d2_model_provider
    n_resolve_d2_model_provider -- "consumes" --> n_implement
    n_inventory_open_decisions -- "consumes" --> n_resolve_d3_runtime_target
    n_resolve_d3_runtime_target -- "consumes" --> n_implement
    n_inventory_open_decisions -- "consumes" --> n_resolve_d4_sandbox_strategy
    n_resolve_d4_sandbox_strategy -- "consumes" --> n_implement
    n_inventory_open_decisions -- "consumes" --> n_resolve_d5_user_interface
    n_resolve_d5_user_interface -- "consumes" --> n_implement
    n_resolve_d1_product_scope -- "consumes" --> n_verify_specification_set
    n_resolve_d2_model_provider -- "consumes" --> n_verify_specification_set
    n_resolve_d3_runtime_target -- "consumes" --> n_verify_specification_set
    n_resolve_d4_sandbox_strategy -- "consumes" --> n_verify_specification_set
    n_resolve_d5_user_interface -- "consumes" --> n_verify_specification_set
```

## Nodes

| ID | Type | State | Executor | Goal | Outputs |
|---|---|---|---|---|---|
| `capture-project-context` | `operation` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for capture project context. | artifact:project-context |
| `define-product-and-scope` | `work` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for define product and scope. | doc/product-spec.md |
| `define-constraints-and-risks` | `work` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for define constraints and risks. | doc/constraints-and-risks.md |
| `define-architecture-and-interfaces` | `work` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for define architecture and interfaces. | doc/architecture-spec.md |
| `define-acceptance-contract` | `work` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for define acceptance contract. | doc/acceptance-spec.md |
| `inventory-open-decisions` | `work` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for inventory open decisions. | doc/open-questions.md |
| `verify-specification-set` | `verification` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for verify specification set. | artifact:specification-verification |
| `approve-specification` | `human_gate` | `planned` | human: human adapter | Produce accepted, reviewable evidence for approve specification. | artifact:specification-approval |
| `implement` | `work` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for implement. | artifact:implementation |
| `verify-delivery` | `verification` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for verify delivery. | artifact:delivery-verification |
| `finish` | `work` | `planned` | agent: agent adapter | Produce accepted, reviewable evidence for finish. | artifact:delivery-record |
| `resolve-d1-product-scope` | `decision` | `needs_human` | human: accountable decision owner | Resolve What is the coding agent for, and what is the v0.1 scope? Internal Gorombo tooling dogfooded on Dan's repos (recommended) vs a product; interactive session agent (recommended) vs task executor. from project evidence and accountable human judgment without inventing an answer. | decision:d1-product-scope |
| `resolve-d2-model-provider` | `decision` | `needs_human` | human: accountable decision owner | Resolve Which model/provider powers the agent and whose credentials? Anthropic API first (recommended, docs' examples assume it) with persistent-state escalation pattern, vs gateway vs local models via Flue custom providers. from project evidence and accountable human judgment without inventing an answer. | decision:d2-model-provider |
| `resolve-d3-runtime-target` | `decision` | `needs_human` | human: accountable decision owner | Resolve Which Flue deployment target for v0.1: Node.js locally or on a DO droplet (recommended — matches local() sandbox, sqlite durability, existing DO usage) vs Cloudflare Workers? from project evidence and accountable human judgment without inventing an answer. | decision:d3-runtime-target |
| `resolve-d4-sandbox-strategy` | `decision` | `needs_human` | human: accountable decision owner | Resolve What execution environment does the agent get in v0.1: local() scoped to a workspace cwd on a trusted host/container/dedicated droplet (recommended) vs a remote sandbox adapter (E2B/Daytona) from the start? from project evidence and accountable human judgment without inventing an answer. | decision:d4-sandbox-strategy |
| `resolve-d5-user-interface` | `decision` | `needs_human` | human: accountable decision owner | Resolve How does the operator talk to the agent in v0.1: CLI + HTTP (recommended) vs CLI only vs adding a channel (Slack/GitHub) now? from project evidence and accountable human judgment without inventing an answer. | decision:d5-user-interface |

## Edges

| ID | From | Type | To | Condition | Artifacts | Bound / exit |
|---|---|---|---|---|---|---|
| `capture-project-context-to-define-product-and-scope` | `capture-project-context` | `consumes` | `define-product-and-scope` | Upstream acceptance evidence is current and verified. | artifact:project-context | — |
| `capture-project-context-to-define-constraints-and-risks` | `capture-project-context` | `consumes` | `define-constraints-and-risks` | Upstream acceptance evidence is current and verified. | artifact:project-context | — |
| `define-product-and-scope-to-define-architecture-and-interfaces` | `define-product-and-scope` | `consumes` | `define-architecture-and-interfaces` | Upstream acceptance evidence is current and verified. | doc/product-spec.md | — |
| `define-constraints-and-risks-to-define-architecture-and-interfaces` | `define-constraints-and-risks` | `consumes` | `define-architecture-and-interfaces` | Upstream acceptance evidence is current and verified. | doc/constraints-and-risks.md | — |
| `define-product-and-scope-to-define-acceptance-contract` | `define-product-and-scope` | `consumes` | `define-acceptance-contract` | Upstream acceptance evidence is current and verified. | doc/product-spec.md | — |
| `define-constraints-and-risks-to-define-acceptance-contract` | `define-constraints-and-risks` | `consumes` | `define-acceptance-contract` | Upstream acceptance evidence is current and verified. | doc/constraints-and-risks.md | — |
| `define-architecture-and-interfaces-to-inventory-open-decisions` | `define-architecture-and-interfaces` | `consumes` | `inventory-open-decisions` | Upstream acceptance evidence is current and verified. | doc/architecture-spec.md | — |
| `define-acceptance-contract-to-inventory-open-decisions` | `define-acceptance-contract` | `consumes` | `inventory-open-decisions` | Upstream acceptance evidence is current and verified. | doc/acceptance-spec.md | — |
| `define-product-and-scope-to-verify-specification-set` | `define-product-and-scope` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | doc/product-spec.md | — |
| `define-constraints-and-risks-to-verify-specification-set` | `define-constraints-and-risks` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | doc/constraints-and-risks.md | — |
| `define-architecture-and-interfaces-to-verify-specification-set` | `define-architecture-and-interfaces` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | doc/architecture-spec.md | — |
| `define-acceptance-contract-to-verify-specification-set` | `define-acceptance-contract` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | doc/acceptance-spec.md | — |
| `inventory-open-decisions-to-verify-specification-set` | `inventory-open-decisions` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | doc/open-questions.md | — |
| `verify-specification-set-to-approve-specification` | `verify-specification-set` | `consumes` | `approve-specification` | Upstream acceptance evidence is current and verified. | artifact:specification-verification | — |
| `approve-specification-to-implement` | `approve-specification` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | artifact:specification-approval | — |
| `define-product-and-scope-to-implement` | `define-product-and-scope` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | doc/product-spec.md | — |
| `define-constraints-and-risks-to-implement` | `define-constraints-and-risks` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | doc/constraints-and-risks.md | — |
| `define-architecture-and-interfaces-to-implement` | `define-architecture-and-interfaces` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | doc/architecture-spec.md | — |
| `define-acceptance-contract-to-implement` | `define-acceptance-contract` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | doc/acceptance-spec.md | — |
| `inventory-open-decisions-to-implement` | `inventory-open-decisions` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | doc/open-questions.md | — |
| `implement-to-verify-delivery` | `implement` | `consumes` | `verify-delivery` | Upstream acceptance evidence is current and verified. | artifact:implementation | — |
| `verify-delivery-to-finish` | `verify-delivery` | `consumes` | `finish` | Upstream acceptance evidence is current and verified. | artifact:delivery-verification | — |
| `approve-specification-approves-implement` | `approve-specification` | `approves` | `implement` | Upstream acceptance evidence is current and verified. | artifact:specification-approval | — |
| `verify-specification-set-feedback-to-inventory-open-decisions` | `verify-specification-set` | `feedback` | `inventory-open-decisions` | Acceptance evidence identifies a correctable failure. | artifact:specification-verification | max 2; Verification passes or two repair traversals exhaust and escalate to human review. |
| `verify-delivery-feedback-to-implement` | `verify-delivery` | `feedback` | `implement` | Acceptance evidence identifies a correctable failure. | artifact:delivery-verification | max 2; Verification passes or two repair traversals exhaust and escalate to human review. |
| `inventory-open-decisions-to-resolve-d1-product-scope` | `inventory-open-decisions` | `consumes` | `resolve-d1-product-scope` | Upstream acceptance evidence is current and verified. | doc/open-questions.md | — |
| `resolve-d1-product-scope-to-implement` | `resolve-d1-product-scope` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | decision:d1-product-scope | — |
| `inventory-open-decisions-to-resolve-d2-model-provider` | `inventory-open-decisions` | `consumes` | `resolve-d2-model-provider` | Upstream acceptance evidence is current and verified. | doc/open-questions.md | — |
| `resolve-d2-model-provider-to-implement` | `resolve-d2-model-provider` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | decision:d2-model-provider | — |
| `inventory-open-decisions-to-resolve-d3-runtime-target` | `inventory-open-decisions` | `consumes` | `resolve-d3-runtime-target` | Upstream acceptance evidence is current and verified. | doc/open-questions.md | — |
| `resolve-d3-runtime-target-to-implement` | `resolve-d3-runtime-target` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | decision:d3-runtime-target | — |
| `inventory-open-decisions-to-resolve-d4-sandbox-strategy` | `inventory-open-decisions` | `consumes` | `resolve-d4-sandbox-strategy` | Upstream acceptance evidence is current and verified. | doc/open-questions.md | — |
| `resolve-d4-sandbox-strategy-to-implement` | `resolve-d4-sandbox-strategy` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | decision:d4-sandbox-strategy | — |
| `inventory-open-decisions-to-resolve-d5-user-interface` | `inventory-open-decisions` | `consumes` | `resolve-d5-user-interface` | Upstream acceptance evidence is current and verified. | doc/open-questions.md | — |
| `resolve-d5-user-interface-to-implement` | `resolve-d5-user-interface` | `consumes` | `implement` | Upstream acceptance evidence is current and verified. | decision:d5-user-interface | — |
| `resolve-d1-product-scope-to-verify-specification-set` | `resolve-d1-product-scope` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | decision:d1-product-scope | — |
| `resolve-d2-model-provider-to-verify-specification-set` | `resolve-d2-model-provider` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | decision:d2-model-provider | — |
| `resolve-d3-runtime-target-to-verify-specification-set` | `resolve-d3-runtime-target` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | decision:d3-runtime-target | — |
| `resolve-d4-sandbox-strategy-to-verify-specification-set` | `resolve-d4-sandbox-strategy` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | decision:d4-sandbox-strategy | — |
| `resolve-d5-user-interface-to-verify-specification-set` | `resolve-d5-user-interface` | `consumes` | `verify-specification-set` | Upstream acceptance evidence is current and verified. | decision:d5-user-interface | — |

## Node contracts

### `capture-project-context` — Capture Project Context

- Goal: Produce accepted, reviewable evidence for capture project context.
- Executor instructions: Perform capture project context within declared permissions and record acceptance evidence.
- Inputs: —
- Resources: —
- Permissions: read [project]; write [—]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `none` — Produces evidence without mutating project state.
- Rollback: none
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The capture project context result satisfies its declared goal and is independently inspectable. Evidence: `evidence:capture-project-context`

### `define-product-and-scope` — Define Product And Scope

- Goal: Produce accepted, reviewable evidence for define product and scope.
- Executor instructions: Perform define product and scope within declared permissions and record acceptance evidence.
- Inputs: artifact:project-context
- Resources: doc/product-spec.md
- Permissions: read [project]; write [doc/product-spec.md]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `reversible` — Define Product And Scope writes bounded project artifacts.
- Rollback: Restore files changed by define-product-and-scope from version control.
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The define product and scope result satisfies its declared goal and is independently inspectable. Evidence: `evidence:define-product-and-scope`

### `define-constraints-and-risks` — Define Constraints And Risks

- Goal: Produce accepted, reviewable evidence for define constraints and risks.
- Executor instructions: Perform define constraints and risks within declared permissions and record acceptance evidence.
- Inputs: artifact:project-context
- Resources: doc/constraints-and-risks.md
- Permissions: read [project]; write [doc/constraints-and-risks.md]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `reversible` — Define Constraints And Risks writes bounded project artifacts.
- Rollback: Restore files changed by define-constraints-and-risks from version control.
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The define constraints and risks result satisfies its declared goal and is independently inspectable. Evidence: `evidence:define-constraints-and-risks`

### `define-architecture-and-interfaces` — Define Architecture And Interfaces

- Goal: Produce accepted, reviewable evidence for define architecture and interfaces.
- Executor instructions: Perform define architecture and interfaces within declared permissions and record acceptance evidence.
- Inputs: doc/product-spec.md, doc/constraints-and-risks.md
- Resources: doc/architecture-spec.md
- Permissions: read [project]; write [doc/architecture-spec.md]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `reversible` — Define Architecture And Interfaces writes bounded project artifacts.
- Rollback: Restore files changed by define-architecture-and-interfaces from version control.
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The define architecture and interfaces result satisfies its declared goal and is independently inspectable. Evidence: `evidence:define-architecture-and-interfaces`

### `define-acceptance-contract` — Define Acceptance Contract

- Goal: Produce accepted, reviewable evidence for define acceptance contract.
- Executor instructions: Perform define acceptance contract within declared permissions and record acceptance evidence.
- Inputs: doc/product-spec.md, doc/constraints-and-risks.md
- Resources: doc/acceptance-spec.md
- Permissions: read [project]; write [doc/acceptance-spec.md]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `reversible` — Define Acceptance Contract writes bounded project artifacts.
- Rollback: Restore files changed by define-acceptance-contract from version control.
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The define acceptance contract result satisfies its declared goal and is independently inspectable. Evidence: `evidence:define-acceptance-contract`

### `inventory-open-decisions` — Inventory Open Decisions

- Goal: Produce accepted, reviewable evidence for inventory open decisions.
- Executor instructions: Perform inventory open decisions within declared permissions and record acceptance evidence.
- Inputs: doc/architecture-spec.md, doc/acceptance-spec.md
- Resources: doc/open-questions.md
- Permissions: read [project]; write [doc/open-questions.md]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `reversible` — Inventory Open Decisions writes bounded project artifacts.
- Rollback: Restore files changed by inventory-open-decisions from version control.
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The inventory open decisions result satisfies its declared goal and is independently inspectable. Evidence: `evidence:inventory-open-decisions`

### `verify-specification-set` — Verify Specification Set

- Goal: Produce accepted, reviewable evidence for verify specification set.
- Executor instructions: Perform verify specification set within declared permissions and record acceptance evidence.
- Inputs: doc/product-spec.md, doc/constraints-and-risks.md, doc/architecture-spec.md, doc/acceptance-spec.md, doc/open-questions.md, decision:d1-product-scope, decision:d2-model-provider, decision:d3-runtime-target, decision:d4-sandbox-strategy, decision:d5-user-interface
- Resources: —
- Permissions: read [project]; write [—]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `none` — Produces evidence without mutating project state.
- Rollback: none
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The verify specification set result satisfies its declared goal and is independently inspectable. Evidence: `evidence:verify-specification-set`

### `approve-specification` — Approve Specification

- Goal: Produce accepted, reviewable evidence for approve specification.
- Executor instructions: Perform approve specification within declared permissions and record acceptance evidence.
- Inputs: artifact:specification-verification
- Resources: —
- Permissions: read [project]; write [—]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `none` — Produces evidence without mutating project state.
- Rollback: none
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (review): The approve specification result satisfies its declared goal and is independently inspectable. Evidence: `evidence:approve-specification`

### `implement` — Implement

- Goal: Produce accepted, reviewable evidence for implement.
- Executor instructions: Perform implement within declared permissions and record acceptance evidence.
- Inputs: artifact:specification-approval, doc/product-spec.md, doc/constraints-and-risks.md, doc/architecture-spec.md, doc/acceptance-spec.md, doc/open-questions.md, decision:d1-product-scope, decision:d2-model-provider, decision:d3-runtime-target, decision:d4-sandbox-strategy, decision:d5-user-interface
- Resources: project implementation
- Permissions: read [project]; write [project implementation]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `reversible` — Implement writes bounded project artifacts.
- Rollback: Restore files changed by implement from version control.
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The implement result satisfies its declared goal and is independently inspectable. Evidence: `evidence:implement`

### `verify-delivery` — Verify Delivery

- Goal: Produce accepted, reviewable evidence for verify delivery.
- Executor instructions: Perform verify delivery within declared permissions and record acceptance evidence.
- Inputs: artifact:implementation
- Resources: —
- Permissions: read [project]; write [—]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `none` — Produces evidence without mutating project state.
- Rollback: none
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The verify delivery result satisfies its declared goal and is independently inspectable. Evidence: `evidence:verify-delivery`

### `finish` — Finish

- Goal: Produce accepted, reviewable evidence for finish.
- Executor instructions: Perform finish within declared permissions and record acceptance evidence.
- Inputs: artifact:delivery-verification
- Resources: reports/delivery-record.md
- Permissions: read [project]; write [reports/delivery-record.md]; external [—]; destructive `false`
- Execution: max `2` attempt(s), `30` minute(s); Every acceptance criterion has durable evidence.
- Side effects: `reversible` — Finish writes bounded project artifacts.
- Rollback: Restore files changed by finish from version control.
- Approval required: `false`
- Acceptance:
  - `evidence-accepted` (artifact): The finish result satisfies its declared goal and is independently inspectable. Evidence: `evidence:finish`

### `resolve-d1-product-scope` — D1 Product Scope

- Goal: Resolve What is the coding agent for, and what is the v0.1 scope? Internal Gorombo tooling dogfooded on Dan's repos (recommended) vs a product; interactive session agent (recommended) vs task executor. from project evidence and accountable human judgment without inventing an answer.
- Executor instructions: Resolve d1-product-scope, record alternatives, criteria, evidence, choice, consequences, and revisit trigger.
- Inputs: doc/open-questions.md
- Resources: doc/decisions/d1-product-scope.md
- Permissions: read [project, doc/open-questions.md]; write [doc/decisions/d1-product-scope.md]; external [—]; destructive `false`
- Execution: max `1` attempt(s), `30` minute(s); The decision record is complete and every acceptance criterion has durable evidence.
- Side effects: `reversible` — Records the d1-product-scope decision.
- Rollback: Restore doc/decisions/d1-product-scope.md from version control.
- Approval required: `false`
- Acceptance:
  - `decision-record-accepted` (review): The accountable owner recorded an evidence-backed choice, consequences, and revisit trigger. Evidence: `doc/decisions/d1-product-scope.md`

### `resolve-d2-model-provider` — D2 Model Provider

- Goal: Resolve Which model/provider powers the agent and whose credentials? Anthropic API first (recommended, docs' examples assume it) with persistent-state escalation pattern, vs gateway vs local models via Flue custom providers. from project evidence and accountable human judgment without inventing an answer.
- Executor instructions: Resolve d2-model-provider, record alternatives, criteria, evidence, choice, consequences, and revisit trigger.
- Inputs: doc/open-questions.md
- Resources: doc/decisions/d2-model-provider.md
- Permissions: read [project, doc/open-questions.md]; write [doc/decisions/d2-model-provider.md]; external [—]; destructive `false`
- Execution: max `1` attempt(s), `30` minute(s); The decision record is complete and every acceptance criterion has durable evidence.
- Side effects: `reversible` — Records the d2-model-provider decision.
- Rollback: Restore doc/decisions/d2-model-provider.md from version control.
- Approval required: `false`
- Acceptance:
  - `decision-record-accepted` (review): The accountable owner recorded an evidence-backed choice, consequences, and revisit trigger. Evidence: `doc/decisions/d2-model-provider.md`

### `resolve-d3-runtime-target` — D3 Runtime Target

- Goal: Resolve Which Flue deployment target for v0.1: Node.js locally or on a DO droplet (recommended — matches local() sandbox, sqlite durability, existing DO usage) vs Cloudflare Workers? from project evidence and accountable human judgment without inventing an answer.
- Executor instructions: Resolve d3-runtime-target, record alternatives, criteria, evidence, choice, consequences, and revisit trigger.
- Inputs: doc/open-questions.md
- Resources: doc/decisions/d3-runtime-target.md
- Permissions: read [project, doc/open-questions.md]; write [doc/decisions/d3-runtime-target.md]; external [—]; destructive `false`
- Execution: max `1` attempt(s), `30` minute(s); The decision record is complete and every acceptance criterion has durable evidence.
- Side effects: `reversible` — Records the d3-runtime-target decision.
- Rollback: Restore doc/decisions/d3-runtime-target.md from version control.
- Approval required: `false`
- Acceptance:
  - `decision-record-accepted` (review): The accountable owner recorded an evidence-backed choice, consequences, and revisit trigger. Evidence: `doc/decisions/d3-runtime-target.md`

### `resolve-d4-sandbox-strategy` — D4 Sandbox Strategy

- Goal: Resolve What execution environment does the agent get in v0.1: local() scoped to a workspace cwd on a trusted host/container/dedicated droplet (recommended) vs a remote sandbox adapter (E2B/Daytona) from the start? from project evidence and accountable human judgment without inventing an answer.
- Executor instructions: Resolve d4-sandbox-strategy, record alternatives, criteria, evidence, choice, consequences, and revisit trigger.
- Inputs: doc/open-questions.md
- Resources: doc/decisions/d4-sandbox-strategy.md
- Permissions: read [project, doc/open-questions.md]; write [doc/decisions/d4-sandbox-strategy.md]; external [—]; destructive `false`
- Execution: max `1` attempt(s), `30` minute(s); The decision record is complete and every acceptance criterion has durable evidence.
- Side effects: `reversible` — Records the d4-sandbox-strategy decision.
- Rollback: Restore doc/decisions/d4-sandbox-strategy.md from version control.
- Approval required: `false`
- Acceptance:
  - `decision-record-accepted` (review): The accountable owner recorded an evidence-backed choice, consequences, and revisit trigger. Evidence: `doc/decisions/d4-sandbox-strategy.md`

### `resolve-d5-user-interface` — D5 User Interface

- Goal: Resolve How does the operator talk to the agent in v0.1: CLI + HTTP (recommended) vs CLI only vs adding a channel (Slack/GitHub) now? from project evidence and accountable human judgment without inventing an answer.
- Executor instructions: Resolve d5-user-interface, record alternatives, criteria, evidence, choice, consequences, and revisit trigger.
- Inputs: doc/open-questions.md
- Resources: doc/decisions/d5-user-interface.md
- Permissions: read [project, doc/open-questions.md]; write [doc/decisions/d5-user-interface.md]; external [—]; destructive `false`
- Execution: max `1` attempt(s), `30` minute(s); The decision record is complete and every acceptance criterion has durable evidence.
- Side effects: `reversible` — Records the d5-user-interface decision.
- Rollback: Restore doc/decisions/d5-user-interface.md from version control.
- Approval required: `false`
- Acceptance:
  - `decision-record-accepted` (review): The accountable owner recorded an evidence-backed choice, consequences, and revisit trigger. Evidence: `doc/decisions/d5-user-interface.md`

## Assumptions

- Project-specific commands and adapter bindings are added only after inspecting the project.

## Risks

- A scaffold is not execution proof; each node still requires project-specific evidence.

## Provenance and validation

Project instructions: none declared.

Canonical source: `development-graph.json`

Run these commands from the `graph-development` skill root after setting `PROJECT_ROOT` to this project's root:

```bash
: "${PROJECT_ROOT:?set PROJECT_ROOT to this project directory}"
python3 scripts/validate_graph.py "$PROJECT_ROOT/development-graph.json"
python3 scripts/render_graph.py "$PROJECT_ROOT/development-graph.json" --output "$PROJECT_ROOT/development-graph.md"
python3 scripts/validate_graph.py "$PROJECT_ROOT/development-graph.json" --markdown "$PROJECT_ROOT/development-graph.md"
```
