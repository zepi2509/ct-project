---
name: rpiv-next
description: Route the repository to the next correct RPIV workflow step. Use when the user says "start the next cycle", "continue RPIV", "what is next", or invokes /skill:rpiv-next. Accepts an optional task subscription argument that describes the next feature/increment to start when no active implementation work remains.
argument-hint: "[optional task subscription / next feature description]"
---

# RPIV Next

Determine and present the next correct RPIV action for this repository without bypassing the artifact workflow.

## Input

`$ARGUMENTS` is optional.

When present, treat it as a **task subscription**: a durable statement of the product increment or task the developer wants the next RPIV cycle to pursue. It is not a direct instruction to edit code. Carry the subscription into the next upstream RPIV skill as the feature/topic text, normally `discover`.

Examples:

```txt
/skill:rpiv-next
/skill:rpiv-next "Add comments and activity history to Kanban cards"
/skill:rpiv-next "Prepare first manual QA and release checklist"
```

## Core Rule

Never code directly from this skill. This skill is a router/checkpoint. It identifies the active artifact, determines the next RPIV stage, and either invokes/follows the appropriate skill workflow when available or tells the user exactly which `/skill:*` command to run next.

## Required Discovery

1. Check repository state:
   - current branch and HEAD
   - `git status --short`
   - recent commits when useful
2. Find RPIV artifacts:
   - `.rpiv/artifacts/discover/`
   - `.rpiv/artifacts/research/`
   - `.rpiv/artifacts/solutions/`
   - `.rpiv/artifacts/designs/`
   - `.rpiv/artifacts/plans/`
   - `.rpiv/artifacts/validation/`
   - `.rpiv/artifacts/reviews/`
   - `.rpiv/test-cases/`
3. Identify the active artifact chain and latest relevant artifact.
4. Read the active artifact before deciding.
5. Respect `AGENTS.md` and any `.rpiv/guidance/**/architecture.md` files that apply.

Use context-mode tools for large output. Keep raw git/log/build output out of the main context.

## Routing Decision Table

Choose the first matching action:

### Dirty working tree

If there are uncommitted implementation changes:

1. If they correspond to an active plan phase, route to:
   ```txt
   /skill:validate <plan-path>
   ```
2. If validation already exists and passes, route to:
   ```txt
   /skill:code-review
   ```
3. If review is complete or the user explicitly wants to save the work, route to:
   ```txt
   /skill:commit
   ```

Do not start a new cycle while unrelated working-tree changes are present unless the user explicitly asks and the changes are safely committed/stashed.

### Active plan with unfinished phase

If a plan exists with unchecked or clearly unfinished phases, route to:

```txt
/skill:implement <plan-path> Phase N
```

Keep scope limited to the next unfinished phase/slice.

### Implemented but not validated

If code appears implemented for a plan but no matching validation artifact exists, route to:

```txt
/skill:validate <plan-path>
```

### Validated but not reviewed

If validation exists for the latest plan and no post-validation review exists, route to:

```txt
/skill:code-review
```

### Reviewed but not committed

If review/fixes are done and the working tree still has changes, route to:

```txt
/skill:commit
```

### Existing upstream artifact ready for next stage

- Latest discover artifact but no research:
  ```txt
  /skill:research <discover-artifact>
  ```
- Latest research artifact but no design/blueprint:
  - Use `design` for complex/cross-layer architecture work.
  - Use `blueprint` for a faster implementation-ready plan when design can be folded into planning.
  ```txt
  /skill:blueprint <research-artifact>
  ```
- Latest solutions artifact:
  ```txt
  /skill:design <solutions-artifact>
  ```
- Latest design artifact but no plan:
  ```txt
  /skill:plan <design-artifact>
  ```
- Latest plan artifact with no implementation:
  ```txt
  /skill:implement <plan-artifact> Phase 1
  ```

### Completed plan and clean tree

If the latest plan is fully implemented, validated, reviewed/committed as appropriate, and the working tree is clean:

- If `$ARGUMENTS` task subscription is present, start a new cycle with:
  ```txt
  /skill:discover "$ARGUMENTS"
  ```
- If no task subscription is present, ask the user for the next increment. Offer 2-4 concrete options when possible, including a custom free-form path.

## Task Subscription Handling

A task subscription is the optional text after `/skill:rpiv-next`. It should be preserved and repeated in the final recommendation.

Rules:

- Do not treat it as permission to skip `discover`.
- Do not implement from it directly.
- If the repository is ready for a new cycle, pass it to `discover` exactly as the next feature/increment description.
- If the repository is not ready for a new cycle, state that the subscription is queued behind the current required RPIV step.
- If multiple active artifacts conflict with the subscription, pause and ask whether to finish the current artifact or start a separate cycle.

## Output Format

Keep the response concise and actionable:

```txt
RPIV next step: <skill command or action>

Active artifact: <path or none>
Reason: <one short paragraph>
Task subscription: <text or none>

Run:
<exact /skill command>
```

If the next step is ambiguous, ask one focused `ask_user_question` question instead of guessing.

## Safety

Ask before:

- changing architecture
- changing persistence/data schema
- destructive git/file operations
- starting a new cycle while the working tree is dirty
- choosing between `design` and `blueprint` when the trade-off matters

If a needed RPIV skill is unavailable in the session, stop and say so. Do not silently substitute an ad hoc workflow.
