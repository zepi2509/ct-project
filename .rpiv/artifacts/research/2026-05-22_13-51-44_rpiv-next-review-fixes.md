---
date: 2026-05-22T13:51:44+0200
author: Noah Zepner
commit: 383ac7e
branch: entry-points
repository: ct-project
topic: "Address findings from .rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md"
tags: [research, codebase, rpiv-next, skill-workflow]
status: complete
last_updated: 2026-05-22T13:51:44+0200
last_updated_by: Noah Zepner
---

# Research: Address rpiv-next review findings

## Research Question

How should the project address findings from `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md` against `.pi/skills/rpiv-next/SKILL.md`, especially failed-validation routing, design-vs-blueprint routing, route coverage, task-subscription persistence, and active-artifact precedence?

## Summary

The `rpiv-next` skill is a first-match workflow router, so missing failure states and ambiguous branches must be made explicit before generic downstream routes can match. Failed validation should never fall through to `/skill:code-review`; it should route to active-phase repair, plan revision when constraints changed, or re-validation after fixes. Research-ready artifacts need an explicit `design` versus `blueprint` decision: complex/cross-layer work should route to `design`, small strongly researched work may route to `blueprint`, and unclear trade-offs should trigger `ask_user_question`. The review's suggestions should also be included: add durable route coverage under `.rpiv/test-cases/` and clarify that queued task subscriptions are response-local unless persisted by `create-handoff` / `resume-handoff`.

## Detailed Findings

### Failed validation must route before code review

- The router table is first-match: `.pi/skills/rpiv-next/SKILL.md:50-52` defines the routing table and says to choose the first matching action.
- The dirty-tree branch only covers active-plan changes, passing validation, and commit/save-work paths at `.pi/skills/rpiv-next/SKILL.md:54-69`.
- The later missing-validation branch only applies when no matching validation artifact exists at `.pi/skills/rpiv-next/SKILL.md:83-88`.
- The broad validated-but-not-reviewed branch routes any existing validation toward code review at `.pi/skills/rpiv-next/SKILL.md:91-96`.
- Review finding Q2 identifies the gap and asks that failed-validation handling be added before code-review routes can match (`.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:42-56`).
- `AGENTS.md:61-64` defines `implement`, `revise`, `validate`, and `code-review` roles; `AGENTS.md:103-107` says blockers or invalid constraints should flow through `revise`, and every cycle should end with validation or documented inability to validate.

A failed validation artifact should be treated as active unfinished work. The next route should be `/skill:implement <plan-path> Phase N` for ordinary implementation fixes, `/skill:revise <plan-path>` when validation reveals invalid plan assumptions or constraints, and `/skill:validate <plan-path>` after fixes or for reruns. `/skill:code-review` should only be emitted after validation passes with no unresolved blockers.

### Validation artifact status needs more than existence checks

- The current validation artifact says Phase 5 was implemented and has passing automated commands at `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md:8-37`.
- It also contains open manual testing checkboxes at `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md:53-74`.
- It concludes `Status: complete for Phase 5` and recommends `/skill:commit` at `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md:76-80`.
- The later review artifact has `status: needs_changes` in frontmatter and heading state at `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:12-21`.
- Precedent lessons in the review warn that validation artifacts can contain operational blockers (`.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:110-112`).

The router should distinguish passed, failed, and partially blocked validation. Passed means matching validation artifact, explicit complete/pass status, passing automated checks, and no blocking manual/open items. Failed means failed commands, incomplete status, unresolved blockers, or unmet success criteria, and should route to repair/revise/revalidate. Partially blocked means open manual/operational issues; the router should ask or route to validation completion rather than code review or commit if the items block acceptance.

### Needs-changes review supersedes completed validation

- `AGENTS.md:5-12` defines `.rpiv/` artifacts as the source of truth and places `code-review` after `validate` in the workflow.
- `rpiv-next` says it must identify and read the active artifact chain before deciding at `.pi/skills/rpiv-next/SKILL.md:31-46`.
- The completed-plan branch only starts a new cycle if the plan is fully implemented, validated, reviewed/committed as appropriate, and the working tree is clean (`.pi/skills/rpiv-next/SKILL.md:132-140`).
- The current review is downstream of validation and unresolved: `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:12-21` reports `needs_changes`.

When a post-validation review exists with `needs_changes`, it becomes the active artifact. The router should not emit `/skill:code-review` again, `/skill:commit`, or `/skill:discover "$ARGUMENTS"` for a new cycle until the review findings are addressed, validated, reviewed as needed, and committed.

### Research-ready artifacts require design-vs-blueprint decision logic

- The research-ready branch currently names both `design` and `blueprint`, but emits only `/skill:blueprint <research-artifact>` at `.pi/skills/rpiv-next/SKILL.md:113-117`.
- `AGENTS.md:58` defines `design` as producing architecture decisions and vertical slices.
- `AGENTS.md:60` defines `blueprint` as a shortcut when a separate design artifact is not needed.
- `AGENTS.md:73-82` says the full pipeline is for complex, cross-cutting, or review-sensitive work, while the lighter pipeline is for cases where research is strong and separate design is unnecessary.
- `AGENTS.md:85` says to use `explore` before `design` when multiple viable implementation approaches and trade-offs matter.
- `.pi/skills/rpiv-next/SKILL.md:169` instructs the router to ask one focused question when the next step is ambiguous, and `.pi/skills/rpiv-next/SKILL.md:179` requires asking before choosing between design and blueprint when the trade-off matters.
- Review finding Q3 calls out the prose/action mismatch at `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:60-74`.

The branch should read the research artifact, route to `/skill:design <research-artifact>` for complex/cross-layer/architecture-sensitive work, route to `/skill:blueprint <research-artifact>` only when research is strong and design can safely fold into planning, route to `explore` or ask when multiple approaches need comparison, and ask a focused `ask_user_question` when the choice is unclear.

### Route coverage should live under `.rpiv/test-cases/`

- `rpiv-next` requires discovering `.rpiv/test-cases/` at `.pi/skills/rpiv-next/SKILL.md:35-43`.
- The route matrix spans dirty-tree, active-plan, validation, review, upstream-artifact, and completed-plan states at `.pi/skills/rpiv-next/SKILL.md:50-140`.
- `AGENTS.md:17-24` defines `.rpiv/test-cases/` as the manual QA coverage location in the artifact flow.
- `AGENTS.md:66-67` names `outline-test-cases` and `write-test-cases` as the test-case inventory/spec skills.
- Review finding Q1 asks for representative route coverage at `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:80-86`.

A lightweight manual QA artifact, for example `.rpiv/test-cases/rpiv-next-routing.md`, should cover at least dirty tree with active plan work, dirty tree with passing validation, dirty tree with failed validation, completed clean plan with task subscription, research-ready simple blueprint route, research-ready complex design route, and ambiguous design-vs-blueprint route.

### Task subscriptions are response-local unless explicitly handed off

- The skill description says the optional argument describes the next feature/increment when no active implementation remains (`.pi/skills/rpiv-next/SKILL.md:2-4`).
- The input section says `$ARGUMENTS` is a durable statement of desired next cycle, not direct permission to edit code, and should normally flow to discover (`.pi/skills/rpiv-next/SKILL.md:13-22`).
- The completed-plan clean-tree branch routes to `/skill:discover "$ARGUMENTS"` at `.pi/skills/rpiv-next/SKILL.md:132-140`.
- Task Subscription Handling says blocked subscriptions should be stated as queued behind the current required RPIV step at `.pi/skills/rpiv-next/SKILL.md:142-152`.
- The output format only preserves the value as response text at `.pi/skills/rpiv-next/SKILL.md:159-164`.
- `AGENTS.md:69` defines `create-handoff` / `resume-handoff` as the skills that preserve or resume session state.
- Review finding Q4 asks to clarify this persistence boundary at `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:90-96`.

The simplest correct semantics are: queued subscriptions are response-local by default. If the queue must survive a session boundary, `rpiv-next` should recommend `create-handoff` with the active artifact, blocking next step, and queued subscription; `resume-handoff` restores it later.

## Code References

- `.pi/skills/rpiv-next/SKILL.md:2-22` — skill frontmatter, optional task subscription description, and examples.
- `.pi/skills/rpiv-next/SKILL.md:25-46` — core no-direct-coding rule and required discovery of RPIV artifact state.
- `.pi/skills/rpiv-next/SKILL.md:50-69` — first-match routing table and current dirty-tree branch.
- `.pi/skills/rpiv-next/SKILL.md:83-96` — missing-validation and broad validated-but-not-reviewed branches.
- `.pi/skills/rpiv-next/SKILL.md:99-104` — reviewed-but-not-committed branch.
- `.pi/skills/rpiv-next/SKILL.md:113-122` — research-ready and solutions-ready upstream artifact branches.
- `.pi/skills/rpiv-next/SKILL.md:132-152` — completed-plan branch and task subscription handling.
- `.pi/skills/rpiv-next/SKILL.md:159-169` — output format and ambiguity path.
- `AGENTS.md:5-28` — RPIV artifact workflow and pipeline ordering.
- `AGENTS.md:55-69` — RPIV skill definitions, including implement, revise, validate, code-review, create-handoff, and resume-handoff.
- `AGENTS.md:72-86` — pipeline choice rules for full pipeline, lightweight research-to-blueprint path, and explore-before-design.
- `AGENTS.md:103-107` — implementation rules for blockers, revise, and validation.
- `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:42-96` — verified review findings Q2, Q3, Q1, and Q4.
- `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md:28-80` — validation results, manual testing checklist, complete status, and next-step recommendation.

## Integration Points

### Inbound References

- Pi skill discovery consumes `.pi/skills/<name>/SKILL.md` by convention; `.pi/skills/rpiv-next/SKILL.md:2-4` registers the skill name, description triggers, and argument hint.
- User invocations such as `/skill:rpiv-next "Use Preline UI as ui lib"` supply the task subscription handled by `.pi/skills/rpiv-next/SKILL.md:13-22` and `.pi/skills/rpiv-next/SKILL.md:142-152`.

### Outbound Dependencies

- `.pi/skills/rpiv-next/SKILL.md:31-46` depends on git status, recent commits, `.rpiv/artifacts/**`, `.rpiv/test-cases/`, `AGENTS.md`, and guidance files to decide the next route.
- `.pi/skills/rpiv-next/SKILL.md:58-140` emits downstream RPIV commands: `validate`, `code-review`, `commit`, `implement`, `research`, `blueprint`, `design`, `plan`, and `discover`.
- `.pi/skills/rpiv-next/SKILL.md:169` depends on `ask_user_question` for ambiguous routes.
- `AGENTS.md:69` provides the handoff mechanism for subscription persistence beyond the current response.

### Infrastructure Wiring

- `.pi/skills/rpiv-next/SKILL.md:1-4` frontmatter registers the project-level skill.
- No TypeScript application build wiring includes `.pi/skills/rpiv-next/SKILL.md`; this is markdown workflow logic only.
- `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md` is currently untracked in the working tree and should be included with the subsequent fix or committed separately.

## Architecture Insights

- `rpiv-next` should remain a router/checkpoint skill, not an implementation skill; `.pi/skills/rpiv-next/SKILL.md:25-27` is the load-bearing constraint.
- Because routing is first-match, failure and blocker states must appear before broad success/downstream routes.
- Artifact status should be stateful and ordered: active needs-changes review outranks completed validation; failed validation outranks code review; dirty unrelated changes block new cycles.
- Research-ready artifact routing should be a sub-decision, not a single hardcoded command.
- Route coverage can be manual and artifact-backed; no code test harness is required for this markdown-only change.
- Task subscription persistence should not be implied by wording alone. Either clarify response-local behavior or explicitly route to handoff when persistence is required.

## Precedents & Lessons

4 similar past changes analyzed.

### Precedent: Add RPIV next-step router skill

**Commit(s)**: `383ac7e` — "Add RPIV next-step router skill" (2026-05-22)

**Blast radius**: 1 file across 1 layer
  skill/ — added `.pi/skills/rpiv-next/SKILL.md` routing table, task subscription handling, and safety rules

**Follow-up fixes**:
- None found; `383ac7e` is HEAD and the review artifact is the pending fix driver.

**Lessons from docs**:
- `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md` — failed-validation handling and design-vs-blueprint routing need explicit branches.

**Takeaway**: Fix first-match router branches explicitly; do not rely on later generic branches to catch failed or ambiguous states.

### Precedent: Enforce RPIV cycle workflow

**Commit(s)**: `17206c7` — "Enforce RPIV cycle workflow" (2026-05-22)

**Blast radius**: 1 file across 1 layer
  agent-guidance/ — tightened `AGENTS.md` mandatory cycle behavior, phase scoping, validation, and artifact recording

**Follow-up fixes**:
- `383ac7e` — "Add RPIV next-step router skill" (2026-05-22) — guidance still needed executable next-step routing.

**Lessons from docs**:
- `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md` — router should privilege `.rpiv/artifacts/` over inference from code or commit history.

**Takeaway**: Workflow instructions should make the operational decision path concrete enough that agents cannot bypass artifacts.

### Precedent: Add RPIV workflow guidance and active Kanban plan

**Commit(s)**: `d1a5afa` — "Add RPIV workflow guidance" (2026-05-22)

**Blast radius**: 2 files across 2 layers
  agent-guidance/ — introduced RPIV pipeline rules in `AGENTS.md`
  artifacts/plans/ — created `.rpiv/artifacts/plans/kanban-project-management-extension.md`

**Follow-up fixes**:
- `17206c7` — "Enforce RPIV cycle workflow" (2026-05-22) — initial guidance needed stronger mandatory cycle behavior.
- `383ac7e` — "Add RPIV next-step router skill" (2026-05-22) — workflow still needed next-step routing.

**Lessons from docs**:
- `.rpiv/artifacts/plans/kanban-project-management-extension.md` — active plans define phase scope and success criteria.

**Takeaway**: Treat plans and validation artifacts as state, not background documentation.

### Precedent: Polish Kanban validation workflow

**Commit(s)**: `712940e` — "Polish Kanban validation workflow" (2026-05-22)

**Blast radius**: 10 files across 5 layers
  artifacts/ — added Phase 5 validation report
  renderer/ — polished main/admin/appointment entry points and shared status UI
  build/ — fixed cross-platform build/deploy/package scripts
  docs/ — updated README
  package/ — wired scripts in `package.json`

**Follow-up fixes**:
- None found within 30 days on Phase 5/product paths.

**Lessons from docs**:
- `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md` — validation can document operational risks and manual QA items even when automated checks pass.

**Takeaway**: Router changes should never route around validation artifacts or residual risks.

### Composite Lessons

- Make first-match routing exhaustive for failure states.
- Keep `.rpiv/artifacts/` authoritative for workflow state.
- Instruction-only workflow changes repeatedly needed stronger enforcement and executable routing.
- Add lightweight route coverage for the router matrix.
- Clarify whether queued subscriptions are response-local or persisted before calling them durable.

## Historical Context (from `.rpiv/artifacts/`)

- `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md` — code review findings for `383ac7e`.
- `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md` — latest validation report for the completed Kanban plan.
- `.rpiv/artifacts/plans/kanban-project-management-extension.md` — original implementation plan and phase structure.

## Developer Context

**Q (`.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:42`, `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:80`): The review marks Q2/Q3 as important and Q1/Q4 as suggestions. Should the fix design cover only important findings, or include the suggestions too?**
A: Include all. Design fixes for Q2/Q3 plus route-coverage and subscription-queue clarification for Q1/Q4.

## Related Research

- None.

## Open Questions

None.
