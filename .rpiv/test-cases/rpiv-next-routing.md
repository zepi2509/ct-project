---
id: rpiv-next-routing
feature: RPIV next-step routing
priority: high
status: draft
tags: [rpiv, workflow, skills, routing]
---

# Test Cases: RPIV Next Routing

## Purpose

Verify `/skill:rpiv-next` routes to the next correct RPIV workflow step without bypassing active artifacts, validation failures, review findings, or queued task subscriptions.

## Preconditions

- Project skill exists at `.pi/skills/rpiv-next/SKILL.md`.
- Active product plan exists at `.rpiv/artifacts/plans/kanban-project-management-extension.md` or a newer active plan.
- Testers can create or inspect representative `.rpiv/artifacts/validation/`, `.rpiv/artifacts/reviews/`, `.rpiv/artifacts/research/`, and `.rpiv/artifacts/solutions/` fixtures.

## Route Matrix

### 1. Dirty tree with active plan work

- [ ] Given `git status --short` shows implementation changes for an active plan phase and no matching validation artifact exists, `/skill:rpiv-next` routes to `/skill:validate <plan-path>`.
- [ ] It does not route to `/skill:discover` even when a task subscription argument is present.

### 2. Dirty tree with failed or blocked validation

- [ ] Given a matching validation artifact records failed checks, incomplete status, unresolved blockers, or blocking manual verification, `/skill:rpiv-next` routes to one of `/skill:implement <plan-path> Phase N`, `/skill:revise <plan-path>`, or `/skill:validate <plan-path>`.
- [ ] It does not route to `/skill:code-review`, `/skill:commit`, or `/skill:discover`.

### 3. Dirty tree with passing validation

- [ ] Given a matching validation artifact explicitly passes and has no unresolved blockers, and no post-validation review exists, `/skill:rpiv-next` routes to `/skill:code-review`.

### 4. Dirty tree after resolved review

- [ ] Given validation passed, review findings are resolved, the working tree still has changes, and the user explicitly wants to save the work, `/skill:rpiv-next` routes to `/skill:commit`.
- [ ] It does not route back to `/skill:code-review` when a post-validation review already exists and is resolved.

### 5. Needs-changes review exists

- [ ] Given a post-validation review artifact has `status: needs_changes` or `status: requesting_changes`, `/skill:rpiv-next` treats the review as the active artifact.
- [ ] If no fix research/design/plan exists, it routes to `/skill:research "Address findings from <review-artifact>"`.
- [ ] If a fix research/design/plan exists, it routes to the next artifact in that fix chain instead of starting duplicate research.

### 6. Completed plan with task subscription

- [ ] Given the latest plan is implemented, validated, reviewed/committed as appropriate, the working tree is clean, and the input is `/skill:rpiv-next "Use Preline UI as ui lib"`, the router emits `/skill:discover "Use Preline UI as ui lib"`.
- [ ] The output repeats `Task subscription: Use Preline UI as ui lib`.

### 7. Blocked task subscription

- [ ] Given the repository is not ready for a new cycle and a task subscription is present, the router states the subscription is queued behind the current required RPIV step in the current response.
- [ ] It does not imply the queue was written to disk.
- [ ] If the user asks to preserve the queue across sessions, the router recommends `/skill:create-handoff` and names `/skill:resume-handoff` as the resume path.

### 8. Research-ready artifact — simple path

- [ ] Given a latest research artifact exists, no design/blueprint exists, and research is strong enough that no separate design artifact is needed, `/skill:rpiv-next` routes to `/skill:blueprint <research-artifact>`.

### 9. Research-ready artifact — complex path

- [ ] Given a latest research artifact exists, no design/blueprint exists, and the work is complex, cross-cutting, architecture-sensitive, a major feature, or likely to need a separate design review beyond routine post-implementation code review, `/skill:rpiv-next` routes to `/skill:design <research-artifact>`.

### 10. Research-ready artifact — competing approaches

- [ ] Given research identifies multiple viable approaches with meaningful trade-offs, `/skill:rpiv-next` routes to `/skill:explore <research-artifact>` before design.

### 11. Research-ready artifact — ambiguous path

- [ ] Given the design-vs-blueprint or explore-vs-design trade-off is unclear, `/skill:rpiv-next` asks one focused `ask_user_question` question instead of guessing.

### 12. Full-flow mode

- [ ] Given `--full-flow` without `--until`, `/skill:rpiv-next` uses the default full-flow boundary of `review`.
- [ ] Given `--full-flow --until review`, `/skill:rpiv-next` continues routing through RPIV artifacts until review or a safety gate, but still uses conservative interaction when approval is required.
- [ ] Given `--low-interaction --full-flow --until review` and a ready plan with no blockers, `/skill:rpiv-next` may route to `/skill:implement <plan-path>` for all remaining phases and records the assumed approval.
- [ ] It still stops for safety gates such as failed validation, blocker review findings, destructive actions, or commit confirmation.

### 13. Unrelated dirty working tree

- [ ] Given unrelated local working-tree changes are present, `/skill:rpiv-next` asks whether to commit, stash, or stop before starting a new cycle.
- [ ] It does not start a new cycle unless the user explicitly asks and the changes are safely committed or stashed.

### 14. Until boundaries

- [ ] Given `--until validate`, full-flow stops after a validation artifact is written for the active plan or scope.
- [ ] Given `--until review`, full-flow stops after a code-review artifact is written and either approved or reported as needing changes.
- [ ] Given `--until commit`, full-flow stops at commit planning/confirmation unless the user has already confirmed the commit plan.

## Regression Checks

- [ ] Failed validation is checked before any active-plan unfinished-phase or broad code-review route can match.
- [ ] Needs-changes review status supersedes active-plan unfinished-phase routing, completed validation, and commit/new-cycle routing.
- [ ] Research-ready routing includes explicit `explore`, `design`, `blueprint`, and ask paths.
- [ ] Low-interaction full-flow mode still preserves safety gates and stop boundaries.
- [ ] Task subscription persistence is response-local unless a handoff is created.
