---
date: 2026-05-22T14:22:18+0200
author: Noah Zepner
commit: 383ac7e
branch: entry-points
repository: ct-project
topic: "RPIV next review fixes"
tags: [plan, blueprint, rpiv-next, skill-workflow]
status: ready
parent: .rpiv/artifacts/research/2026-05-22_13-51-44_rpiv-next-review-fixes.md
phase_count: 4
unresolved_phase_count: 0
last_updated: 2026-05-22T14:22:18+0200
last_updated_by: Noah Zepner
---

# RPIV Next Review Fixes Implementation Plan

## Overview

Fix the project-level `rpiv-next` router skill so the first-match routing table handles failed validation, blocked validation, needs-changes reviews, research-ready design-vs-blueprint choices, and task-subscription persistence without bypassing RPIV artifacts. Add a lightweight manual route checklist under `.rpiv/test-cases/` so the markdown workflow matrix has durable coverage.

## Requirements

- Address Q2 from `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md`: failed validation must route to repair/revise/revalidate before code review can match.
- Address Q3: the research-ready branch must emit `design`, `blueprint`, `explore`, or ask based on evidence rather than always emitting `blueprint`.
- Address Q1: add durable route coverage for representative `rpiv-next` states.
- Address Q4: clarify that queued task subscriptions are response-local unless persisted through handoff.
- Preserve `rpiv-next` as a router/checkpoint skill, not an implementation skill.
- Keep all changes markdown-only: `.pi/skills/rpiv-next/SKILL.md` and `.rpiv/test-cases/rpiv-next-routing.md`.

## Current State Analysis

### Key Discoveries

- `.pi/skills/rpiv-next/SKILL.md:50-52` defines a first-match routing table, so failure states must appear before broad success/downstream branches.
- `.pi/skills/rpiv-next/SKILL.md:54-69` handles dirty working trees but only defines passing-validation and commit/save-work paths, not failed validation.
- `.pi/skills/rpiv-next/SKILL.md:91-96` routes existing validation to `code-review` without distinguishing passed, failed, or blocked validation artifacts.
- `.pi/skills/rpiv-next/SKILL.md:113-117` says to choose `design` or `blueprint` but only emits `/skill:blueprint <research-artifact>`.
- `.pi/skills/rpiv-next/SKILL.md:142-152` says blocked task subscriptions are queued but does not name a persistence mechanism.
- `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:42-96` verifies Q2/Q3 as important and Q1/Q4 as suggestions.
- `AGENTS.md:55-69` defines the downstream RPIV skill roles used by the router.
- `AGENTS.md:72-86` defines full-pipeline versus lighter blueprint routing and `explore` before `design` when trade-offs matter.
- `AGENTS.md:103-107` says blockers and invalid plan assumptions should use `revise`, and implementation cycles should end with validation.

## Desired End State

```txt
/skill:rpiv-next
# If latest review is needs_changes:
RPIV next step: address review findings
Run:
/skill:revise <plan-path> or /skill:implement <plan-path> Phase N
```

```txt
/skill:rpiv-next "Use Preline UI as ui lib"
# Only after plan is implemented, validation passed, review resolved/committed, and tree clean:
Run:
/skill:discover "Use Preline UI as ui lib"
```

```txt
# Latest research artifact, ambiguous complexity:
rpiv-next asks one focused design-vs-blueprint question instead of always emitting blueprint.
```

## What We're NOT Doing

- Not editing application TypeScript, build scripts, package metadata, or ChurchTools extension runtime code.
- Not implementing automated parser code for validation/review status; this plan updates workflow instructions and manual route coverage only.
- Not creating a new RPIV skill beyond the existing `rpiv-next` skill.
- Not starting the queued Preline UI product cycle until the review-fix cycle is implemented, validated, reviewed, and committed.

## Decisions

### Include all review findings

**Decision**: Address Q2/Q3 and Q1/Q4 in this plan.

**Evidence**: The developer chose “Include all” for the research checkpoint grounded in `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:42` and `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:80`.

### Keep the fix markdown-only

**Decision**: Modify `.pi/skills/rpiv-next/SKILL.md` and add `.rpiv/test-cases/rpiv-next-routing.md`.

**Evidence**: `rpiv-next` is a markdown skill loaded by Pi convention through `.pi/skills/rpiv-next/SKILL.md:1-4`; no TypeScript app wiring consumes this file.

### Failed validation routes before code review

**Decision**: Add failed/blocked validation branches before any `code-review` branch can match.

**Evidence**: `.pi/skills/rpiv-next/SKILL.md:50-52` first-match routing makes placement load-bearing, and `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:42-56` verifies the current gap.

### Research-ready branch becomes a sub-decision

**Decision**: Replace the single blueprint command with rules for `explore`, `design`, `blueprint`, or `ask_user_question`.

**Evidence**: `AGENTS.md:72-86` distinguishes full pipeline, blueprint fast path, and explore-before-design; `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:60-74` verifies the current branch diverges from that rule.

### Queued subscriptions are response-local unless handed off

**Decision**: Clarify that “queued” means repeated in the current recommendation unless the user asks for session persistence, in which case route to `create-handoff` / `resume-handoff`.

**Evidence**: `.pi/skills/rpiv-next/SKILL.md:159-164` only has a response field, while `AGENTS.md:69` names handoff skills as the persistence mechanism.

## Phase 1: Status precedence and failed-validation routing

### Overview

Add explicit validation-status and needs-changes-review routing before broad code-review/commit/new-cycle branches. Depends on no previous phase.

### Changes Required:

#### 1. .pi/skills/rpiv-next/SKILL.md:54-104

**File**: `.pi/skills/rpiv-next/SKILL.md`
**Changes**: MODIFY — replace dirty-tree, validation, and review branches with status-aware routing.

````markdown
### Dirty working tree

If there are uncommitted changes, first classify whether they are implementation changes for the active plan, RPIV artifact-only review/research/plan updates, or unrelated local work.

1. If a post-validation review exists with `needs_changes` or `requesting_changes`, treat that review as the active artifact. Route to fixing the review findings before commit or a new cycle:
   ```txt
   /skill:research "Address findings from <review-artifact>"
   ```
   If the fix is already planned, route to the active fix plan's next implement/validate step instead.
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
4. If a matching validation artifact exists and passes with no unresolved blockers, route to:
   ```txt
   /skill:code-review
   ```
5. If review findings are resolved and the user explicitly wants to save the work, route to:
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
````

### Success Criteria:

#### Automated Verification:
- [ ] `grep -n "Validation failed or blocked" .pi/skills/rpiv-next/SKILL.md` returns a heading before `Validated but not reviewed`.
- [ ] `grep -n "Review needs changes" .pi/skills/rpiv-next/SKILL.md` returns a heading before `Reviewed but not committed`.
- [ ] `grep -n "needs_changes\|requesting_changes" .pi/skills/rpiv-next/SKILL.md` shows review-status handling.

#### Manual Verification:
- [ ] A failed or blocked validation artifact routes to implement/revise/validate, not code-review.
- [ ] A `needs_changes` review artifact takes precedence over completed validation and blocks commit/new-cycle routing.
- [ ] A passing validation artifact with no review routes to `/skill:code-review`.

## Phase 2: Research-ready design-vs-blueprint routing

### Overview

Split the research-ready artifact branch into explicit explore/design/blueprint/ask routing. Depends on Phase 1; can be reviewed independently from Phase 3 after Phase 1 lands.

### Changes Required:

#### 1. .pi/skills/rpiv-next/SKILL.md:111-122

**File**: `.pi/skills/rpiv-next/SKILL.md`
**Changes**: MODIFY — replace the research-ready branch with a conditional sub-decision.

````markdown
- Latest research artifact but no design/blueprint:
  1. Read the research artifact and classify the implementation path before emitting a command.
  2. If the research identifies multiple viable approaches with meaningful trade-offs, route to exploration first:
     ```txt
     /skill:explore <research-artifact>
     ```
     After a solutions artifact exists, route to `/skill:design <solutions-artifact>`.
  3. If the work is complex, cross-cutting, architecture-sensitive, a major feature, or likely to need review, route to:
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
````

### Success Criteria:

#### Automated Verification:
- [ ] `grep -n "/skill:design <research-artifact>" .pi/skills/rpiv-next/SKILL.md` returns a research-ready route.
- [ ] `grep -n "/skill:blueprint <research-artifact>" .pi/skills/rpiv-next/SKILL.md` returns a research-ready route.
- [ ] `grep -n "/skill:explore <research-artifact>" .pi/skills/rpiv-next/SKILL.md` returns an unresolved-trade-off route.
- [ ] `grep -n "ask_user_question" .pi/skills/rpiv-next/SKILL.md` shows the ambiguous research-ready path.

#### Manual Verification:
- [ ] Complex/cross-layer research routes to `/skill:design <research-artifact>`.
- [ ] Small strongly researched work routes to `/skill:blueprint <research-artifact>`.
- [ ] Multiple viable approaches route to `/skill:explore <research-artifact>` or ask if unclear.

## Phase 3: Task subscription persistence clarification

### Overview

Clarify response-local queued subscriptions and handoff-backed persistence. Depends on Phase 1; can be reviewed independently from Phase 2 after Phase 1 lands.

### Changes Required:

#### 1. .pi/skills/rpiv-next/SKILL.md:13-17

**File**: `.pi/skills/rpiv-next/SKILL.md`
**Changes**: MODIFY — qualify the input description so task-subscription intent is durable but queue persistence is not implied.

```markdown
When present, treat it as a **task subscription**: a statement of the product increment or task the developer wants the next RPIV cycle to pursue. It is not a direct instruction to edit code, and it is not persisted by `rpiv-next` unless a handoff is created. Carry the subscription into the next upstream RPIV skill as the feature/topic text, normally `discover`, when the repository is ready.
```

#### 2. .pi/skills/rpiv-next/SKILL.md:142-152

**File**: `.pi/skills/rpiv-next/SKILL.md`
**Changes**: MODIFY — clarify task-subscription persistence semantics.

```markdown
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
```

### Success Criteria:

#### Automated Verification:
- [ ] `grep -n "not persisted by .*rpiv-next" .pi/skills/rpiv-next/SKILL.md` confirms the input description no longer implies automatic durable queue persistence.
- [ ] `grep -n "response-local" .pi/skills/rpiv-next/SKILL.md` confirms queued subscriptions are not implicitly persistent.
- [ ] `grep -n "create-handoff\|resume-handoff" .pi/skills/rpiv-next/SKILL.md` confirms the persistence mechanism is named.

#### Manual Verification:
- [ ] Blocked task subscriptions remain visible in the final recommendation without implying file-backed persistence.
- [ ] Session-boundary persistence routes to `/skill:create-handoff` and later `/skill:resume-handoff`.

## Phase 4: Route coverage checklist and final validation

### Overview

Add manual route coverage for the router matrix and verify the review findings are covered. Depends on Phases 1-3.

### Changes Required:

#### 1. .rpiv/test-cases/ directory

**File**: `.rpiv/test-cases/`
**Changes**: NEW — ensure the manual QA directory exists before writing route coverage.

```bash
mkdir -p .rpiv/test-cases
```

#### 2. .rpiv/test-cases/rpiv-next-routing.md

**File**: `.rpiv/test-cases/rpiv-next-routing.md`
**Changes**: NEW — manual QA checklist for representative `rpiv-next` routing states.

```markdown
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

### 4. Needs-changes review exists

- [ ] Given a post-validation review artifact has `status: needs_changes` or `status: requesting_changes`, `/skill:rpiv-next` treats the review as the active artifact.
- [ ] If no fix research/design/plan exists, it routes to `/skill:research "Address findings from <review-artifact>"`.
- [ ] If a fix research/design/plan exists, it routes to the next artifact in that fix chain instead of starting duplicate research.

### 5. Completed plan with task subscription

- [ ] Given the latest plan is implemented, validated, reviewed/committed as appropriate, the working tree is clean, and the input is `/skill:rpiv-next "Use Preline UI as ui lib"`, the router emits `/skill:discover "Use Preline UI as ui lib"`.
- [ ] The output repeats `Task subscription: Use Preline UI as ui lib`.

### 6. Blocked task subscription

- [ ] Given the repository is not ready for a new cycle and a task subscription is present, the router states the subscription is queued behind the current required RPIV step in the current response.
- [ ] It does not imply the queue was written to disk.
- [ ] If the user asks to preserve the queue across sessions, the router recommends `/skill:create-handoff` and names `/skill:resume-handoff` as the resume path.

### 7. Research-ready artifact — simple path

- [ ] Given a latest research artifact exists, no design/blueprint exists, and research is strong enough that no separate design artifact is needed, `/skill:rpiv-next` routes to `/skill:blueprint <research-artifact>`.

### 8. Research-ready artifact — complex path

- [ ] Given a latest research artifact exists, no design/blueprint exists, and the work is complex, cross-cutting, architecture-sensitive, a major feature, or likely to need review, `/skill:rpiv-next` routes to `/skill:design <research-artifact>`.

### 9. Research-ready artifact — competing approaches

- [ ] Given research identifies multiple viable approaches with meaningful trade-offs, `/skill:rpiv-next` routes to `/skill:explore <research-artifact>` before design.

### 10. Research-ready artifact — ambiguous path

- [ ] Given the design-vs-blueprint or explore-vs-design trade-off is unclear, `/skill:rpiv-next` asks one focused `ask_user_question` question instead of guessing.

## Regression Checks

- [ ] Failed validation is checked before any broad code-review route can match.
- [ ] Needs-changes review status supersedes completed validation and blocks commit/new-cycle routing.
- [ ] Research-ready routing includes explicit `explore`, `design`, `blueprint`, and ask paths.
- [ ] Task subscription persistence is response-local unless a handoff is created.
```

### Success Criteria:

#### Automated Verification:
- [ ] `test -d .rpiv/test-cases` confirms the manual QA directory exists.
- [ ] `test -f .rpiv/test-cases/rpiv-next-routing.md` confirms the checklist exists.
- [ ] `grep -n "failed or blocked validation" .rpiv/test-cases/rpiv-next-routing.md` confirms Q2 coverage.
- [ ] `grep -n "Research-ready artifact" .rpiv/test-cases/rpiv-next-routing.md` confirms Q3 coverage.
- [ ] `grep -n "Blocked task subscription" .rpiv/test-cases/rpiv-next-routing.md` confirms Q4 coverage.
- [ ] `grep -n "needs_changes\|requesting_changes" .rpiv/test-cases/rpiv-next-routing.md` confirms review-status coverage.

#### Manual Verification:
- [ ] Checklist covers dirty tree, failed validation, needs-changes review, completed plan with subscription, research-ready simple/complex/trade-off/ambiguous routes, and handoff-backed subscription persistence.
- [ ] Checklist wording matches the final router semantics from Phases 1-3.
- [ ] Markdown renders with unbroken fences, and every `/skill:*` command spelling matches the final router/checklist text exactly.

## Ordering Constraints

- Phase 1 must land first because it changes first-match routing precedence for downstream branches.
- Phases 2 and 3 both modify `.pi/skills/rpiv-next/SKILL.md`; apply them sequentially after Phase 1 to avoid overlapping edits.
- Phase 4 should land last so its checklist reflects the final router semantics from Phases 1-3.
- No phases can run in parallel during implementation because the first three phases edit the same markdown skill and Phase 4 verifies their combined behavior.

## Verification Notes

- Verify Q2: failed validation cannot fall through to `/skill:code-review` or `/skill:commit`.
- Verify Q3: research-ready artifacts have explicit `explore`, `design`, `blueprint`, and ambiguous ask paths.
- Verify Q1: `.rpiv/test-cases/rpiv-next-routing.md` covers dirty tree, completed plan with subscription, research-ready simple/complex, and ambiguous design-vs-blueprint routes.
- Verify Q4: task subscription text states response-local queue semantics and names `create-handoff` / `resume-handoff` for persistence.
- Check markdown for broken fences and exact command spellings.

## Performance Considerations

No runtime performance impact. The changes affect markdown instructions consumed by Pi agents and one manual test-case artifact.

## Migration Notes

No data migration, schema migration, or backward compatibility work is required. Existing invocations of `/skill:rpiv-next` keep the same command name and optional argument shape.

## Pattern References

- `.pi/skills/rpiv-next/SKILL.md:1-181` — existing project skill style and routing table structure.
- `.rpiv/artifacts/plans/kanban-project-management-extension.md:1-191` — existing RPIV plan artifact style.
- `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md:53-80` — checklist format for manual verification.
- `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:40-122` — review findings and recommendations driving this plan.

## Developer Context

**Q (`.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:42`, `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md:80`): The review marks Q2/Q3 as important and Q1/Q4 as suggestions. Should the fix design cover only important findings, or include the suggestions too?**
A: Include all. Design fixes for Q2/Q3 plus route-coverage and subscription-queue clarification for Q1/Q4.

**Q (Design checkpoint): Design: rpiv-next review fixes. Approach: make first-match routing exhaustive for failed/blocked validation and needs-changes reviews, split research-ready routing into design/blueprint/explore-or-ask paths, clarify subscription persistence, and add a manual route checklist under .rpiv/test-cases/. Scope: modify .pi/skills/rpiv-next/SKILL.md and add .rpiv/test-cases/rpiv-next-routing.md. Ready to proceed to decomposition?**
A: Proceed.

**Q (Decomposition checkpoint): 4 phases for rpiv-next review fixes. Phase 1: status precedence and failed-validation routing. Phase 2: design/blueprint/explore routing. Phase 3: subscription persistence wording. Phase 4: route coverage checklist and validation. Approve decomposition?**
A: Approve.

## Plan History

- Phase 1: Status precedence and failed-validation routing — approved as generated
- Phase 2: Research-ready design-vs-blueprint routing — approved as generated
- Phase 3: Task subscription persistence clarification — approved as generated; Step 8 concern applied by adding input-section non-persistence wording
- Phase 4: Route coverage checklist and final validation — approved as generated; Step 8 blocker/concern applied by adding directory creation and markdown/command-spelling verification

## Plan Review (Step 8)

_Independent post-finalization review by artifact-code-reviewer and artifact-coverage-reviewer subagents. Findings triaged at Step 9._

| source | plan-loc | codebase-loc | severity | dimension | finding | recommendation | resolution |
| ------ | -------- | ------------ | -------- | --------- | ------- | -------------- | ---------- |
| code | Phase 4 §1 (rpiv-next-routing.md) | <n/a> | blocker | actionability | `.rpiv/test-cases/` does not exist at HEAD, and Phase 4 writes `.rpiv/test-cases/rpiv-next-routing.md` without first scaffolding the parent directory | Add an explicit Phase 4 step to create `.rpiv/test-cases/` before writing `rpiv-next-routing.md` | applied: added Phase 4 directory creation step and `test -d .rpiv/test-cases` criterion |
| code | Phase 3 §1 (SKILL.md) | `.pi/skills/rpiv-next/SKILL.md:15` | concern | code-quality | Phase 3 says queued subscriptions are “response-local,” but the unchanged Input section still calls `$ARGUMENTS` “a durable statement,” leaving contradictory persistence semantics in the same skill | Modify the Input section in Phase 3 to remove or qualify “durable statement” so it matches response-local queue semantics | applied: added Phase 3 input-section replacement and grep criterion for non-persistence wording |
| coverage | ## Verification Notes §5 | <n/a> | concern | verification-coverage | Note "Check markdown for broken fences and exact command spellings." has no Success Criteria bullet and no code-level mirror | Add a Phase 4 manual verification bullet: "Markdown renders with unbroken fences, and every `/skill:*` command spelling matches the final router/checklist text exactly." | applied: added Phase 4 manual verification bullet for markdown rendering and exact command spellings |

## References

- `.rpiv/artifacts/research/2026-05-22_13-51-44_rpiv-next-review-fixes.md`
- `.rpiv/artifacts/reviews/2026-05-22_13-33-29_commit.md`
- `.pi/skills/rpiv-next/SKILL.md`
- `AGENTS.md`
