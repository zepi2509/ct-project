---
name: rpiv-next
description: Route the repository to the next correct RPIV workflow step, with optional low-interaction/full-flow modes. Use when the user says "start the next cycle", "continue RPIV", "what is next", or invokes /skill:rpiv-next. Accepts flags plus an optional task subscription argument that describes the next feature/increment to start when no active implementation work remains.
argument-hint: "[--low-interaction] [--full-flow] [--until validate|review|commit] [optional task subscription]"
---

# RPIV Next

Determine and present the next correct RPIV action for this repository without bypassing the artifact workflow.

## Input

`$ARGUMENTS` is optional.

Parse leading flags first; the remaining text is the **task subscription**.

Supported flags:

- `--low-interaction` — keep the full RPIV workflow, but auto-select recommended/default options and batch checkpoints unless a safety gate requires asking.
- `--full-flow` — continue routing through the full artifact pipeline instead of stopping after one next-step recommendation, until the chosen `--until` boundary or a safety gate.
- `--until validate|review|commit` — stop after validation, code review, or commit recommendation/completion. Default for `--full-flow` is `review`.

When present, treat it as a **task subscription**: a statement of the product increment or task the developer wants the next RPIV cycle to pursue. It is not a direct instruction to edit code, and it is not persisted by `rpiv-next` unless a handoff is created. Carry the subscription into the next upstream RPIV skill as the feature/topic text, normally `discover`, when the repository is ready.

Examples:

```txt
/skill:rpiv-next
/skill:rpiv-next "Add comments and activity history to Kanban cards"
/skill:rpiv-next --low-interaction --full-flow --until review "Use Preline UI as ui lib"
/skill:rpiv-next "Prepare first manual QA and release checklist"
```

## Core Rule

Never code directly from this skill. This skill is a router/checkpoint. It identifies the active artifact, determines the next RPIV stage, and either invokes/follows the appropriate skill workflow when available or tells the user exactly which `/skill:*` command to run next.

Low-interaction/full-flow modes reduce confirmation prompts; they do not remove RPIV artifacts, validation, review, or safety gates.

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

## Interaction Policy

Default mode is conservative: recommend exactly one next step and ask whenever the route is ambiguous.

When `--low-interaction` is present:

- Auto-select options explicitly labeled Recommended when they do not cross a safety gate.
- Batch independent checkpoints into one question when possible.
- Do not ask for routine slice/phase approval when the generated artifact, verifier, or reviewer reports no blocker/violation; record the assumed approval in Developer Context or the final response.
- Prefer the repository's established default pipeline choices from `AGENTS.md` when evidence is clear.
- Still ask before every safety gate listed below.

When `--full-flow` is present:

- Treat the routing table as a loop: after each completed RPIV skill, re-run this routing decision against the new artifact/working-tree state.
- Continue until the `--until` boundary is reached, a safety gate requires input, validation/review fails, or a required skill is unavailable.
- Preserve phase boundaries. Implementation may run all phases only when the active plan is ready, the user requested low-interaction/full-flow, and the plan has no unresolved blockers.
- Always produce/update the expected `.rpiv/` artifact at each stage before moving to the next stage.

Stop boundaries:

- `--until validate`: stop after a validation artifact is written for the active plan/scope.
- `--until review`: stop after a code-review artifact is written and either approved or reported as needing changes.
- `--until commit`: stop after commit planning/confirmation or after the commit is created when the user has already confirmed.

## Routing Decision Table

Choose the first matching action:

### Dirty working tree

If there are uncommitted changes, first classify whether they are implementation changes for the active plan, RPIV artifact-only review/research/plan updates, or unrelated local work.

1. If a post-validation review exists with `needs_changes` or `requesting_changes`, treat that review as the active artifact. Route to fixing the review findings before commit or a new cycle:
   ```txt
   /skill:research "Address findings from <review-artifact>"
   ```
   If a fix research/design/plan artifact already exists for that review, route to the next artifact in that fix chain instead of starting duplicate research.
2. If changes correspond to an active plan phase and no matching validation artifact exists, route to:
   ```txt
   /skill:validate <plan-path>
   ```
3. If a matching validation artifact exists and records failed checks, incomplete status, unresolved blockers, or blocking manual verification, do **not** route to code review. Route according to the failure cause:
   - ordinary implementation mismatch:
     ```txt
     /skill:implement <plan-path> Phase N
     ```
   - invalid plan assumption, changed constraint, or review feedback that changes scope:
     ```txt
     /skill:revise <plan-path>
     ```
   - transient/incomplete validation that needs to be rerun after fixes:
     ```txt
     /skill:validate <plan-path>
     ```
4. If a matching validation artifact exists and passes with no unresolved blockers, and no post-validation review exists, route to:
   ```txt
   /skill:code-review
   ```
5. If review findings are resolved and the user explicitly wants to save the work, route to:
   ```txt
   /skill:commit
   ```

For RPIV artifact-only changes, route according to the active artifact chain or commit/review state those artifacts represent. For unrelated local work, ask whether to commit, stash, or stop before starting a new cycle.

Do not start a new cycle while unrelated working-tree changes are present unless the user explicitly asks and the changes are safely committed/stashed.

### Active plan with unfinished phase

If a plan exists with unchecked or clearly unfinished phases, and no failed/blocked validation artifact or `needs_changes` / `requesting_changes` review supersedes it, route to:

```txt
/skill:implement <plan-path> Phase N
```

Keep scope limited to the next unfinished phase/slice by default.

In `--low-interaction --full-flow` mode, if the plan is ready and has no unresolved blockers, you may route to implement all remaining phases sequentially:

```txt
/skill:implement <plan-path>
```

Record that this assumed approval to continue through phases was taken under low-interaction mode.

### Implemented but not validated

If code appears implemented for a plan but no matching validation artifact exists, route to:

```txt
/skill:validate <plan-path>
```

### Validation failed or blocked

If a matching validation artifact exists but records failed checks, incomplete status, unresolved blockers, or blocking manual verification, route to the active repair path before review:

- ordinary implementation mismatch:
  ```txt
  /skill:implement <plan-path> Phase N
  ```
- invalid plan assumption, changed constraint, or review feedback that changes scope:
  ```txt
  /skill:revise <plan-path>
  ```
- validation needs to be rerun after fixes:
  ```txt
  /skill:validate <plan-path>
  ```

### Validated but not reviewed

If validation exists for the latest plan, explicitly passes, and has no unresolved blockers or blocking manual verification, but no post-validation review exists, route to:

```txt
/skill:code-review
```

### Review needs changes

If a post-validation review exists with `needs_changes` or `requesting_changes`, treat it as the active artifact and route to addressing that review before commit or a new cycle:

```txt
/skill:research "Address findings from <review-artifact>"
```

If a research/design/plan artifact already exists for that review, route to the next artifact in that fix chain instead of starting duplicate research.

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
  1. Read the research artifact and classify the implementation path before emitting a command.
  2. If the research identifies multiple viable approaches with meaningful trade-offs, route to exploration first:
     ```txt
     /skill:explore <research-artifact>
     ```
     After a solutions artifact exists, route to `/skill:design <solutions-artifact>`.
  3. If the work is complex, cross-cutting, architecture-sensitive, a major feature, or likely to need a separate design review beyond routine post-implementation code review, route to:
     ```txt
     /skill:design <research-artifact>
     ```
  4. If research is strong, scope is small, and a separate design artifact is not needed, route to:
     ```txt
     /skill:blueprint <research-artifact>
     ```
  5. If the design-vs-blueprint or explore-vs-design trade-off is unclear, ask one focused `ask_user_question` question instead of guessing.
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

- If a parsed task subscription is present, start a new cycle with:
  ```txt
  /skill:discover "<task-subscription>"
  ```
- If no task subscription is present, ask the user for the next increment. Offer 2-4 concrete options when possible, including a custom free-form path.

## Task Subscription Handling

A task subscription is the optional text after `/skill:rpiv-next`. It should be preserved and repeated in the final recommendation.

By default, a queued subscription is **response-local**: it is repeated in the current `rpiv-next` output behind the blocking RPIV step, but it is not written to disk by this skill. If the developer needs the subscription to survive a session boundary, route to `/skill:create-handoff` after stating the current required step so the handoff can record the active artifact, blocker, and queued subscription for `/skill:resume-handoff`.

Rules:

- Do not treat it as permission to skip `discover`.
- Do not implement from it directly.
- If the repository is ready for a new cycle, pass it to `discover` exactly as the next feature/increment description.
- If the repository is not ready for a new cycle, state that the subscription is queued behind the current required RPIV step in the current response.
- If the user asks to pause, preserve the queue across sessions, or resume later, recommend `/skill:create-handoff` and include the queued subscription in the handoff context.
- If multiple active artifacts conflict with the subscription, pause and ask whether to finish the current artifact or start a separate cycle.

## Output Format

Keep the response concise and actionable:

```txt
RPIV next step: <skill command or action>

Mode: <default | low-interaction | full-flow until validate|review|commit | low-interaction full-flow until validate|review|commit>
Active artifact: <path or none>
Reason: <one short paragraph>
Task subscription: <text or none>
Assumed approvals: <none or concise list of low-interaction defaults taken>

Run:
<exact /skill command or command sequence>
```

If the next step is ambiguous, ask one focused `ask_user_question` question instead of guessing.

## Safety

Ask before:

- changing architecture
- changing persistence/data schema
- destructive git/file operations
- starting a new cycle while the working tree is dirty
- choosing between `design`, `blueprint`, and `explore` when the trade-off matters and evidence is unclear
- applying or dismissing code-review findings
- committing changes unless the user already confirmed the commit plan
- continuing after failed validation, blocker findings, missing required artifacts, or a verifier/reviewer violation

If a needed RPIV skill is unavailable in the session, stop and say so. Do not silently substitute an ad hoc workflow.
