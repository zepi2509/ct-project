---
date: 2026-05-23T15:55:00+0200
author: Noah Zepner
commit: 10c0ba3
branch: entry-points
repository: ct-project
topic: "Address review findings I1 archived appointment cards and I2 done-column completedAt desync"
tags: [research, codebase, kanban, review-fixes, appointment-details, admin, completion]
status: complete
last_updated: 2026-05-23T15:55:00+0200
last_updated_by: Noah Zepner
---

# Research: Review fixes for archived projects and completion sync

## Research Question

Address findings from `.rpiv/artifacts/reviews/2026-05-23_15-31-28_modified.md` for Kanban UI DaisyUI changes, specifically:

- I1: archived-project cards remain visible/linkable in appointment details.
- I2: done-column reconfiguration desynchronizes completed stats from `completedAt`.

## Summary

The review findings are verified against current code. Project archival only sets `Project.archived`, while appointment details filters linked and linkable cards by `Card.archived` only, so cards owned by archived projects can still appear in appointment views and the existing-card selector. The least invasive fix is to make appointment `activeCards()` project-aware so appointment surfaces use the same active-project boundary already used by main/admin.

Completion state has two live meanings: visible board stats count cards currently in columns whose `isDoneColumn` is true, while `Card.completedAt` records the last main-board movement into/out of a done column. Admin done-column reconfiguration changes column flags without inspecting cards, so existing card timestamps can become stale. The authoritative mutation point for this review fix is admin `updateColumn()`: when a board's done-column flag changes, reconcile cards on that board against the new done-column set before persisting.

## Developer Context

- Auto mode selected safe defaults from the review artifact: fix I1 by filtering appointment cards by active owning project, not by cascading archive state to child cards.
- Auto mode selected safe defaults from the review artifact: fix I2 by reconciling `completedAt` when admin changes done-column flags, preserving the existing field as meaningful completion history.
- No product-direction question was asked because both choices directly satisfy the reviewed user-facing contracts without changing persistence schema.

## Findings

### I1 — Archived-project appointment visibility

- `Project.archived` is independent from `Card.archived`: `src/domain/kanban.ts:10-16`, `src/domain/kanban.ts:44-59`.
- `Card` stores graph ownership with `projectId`, `boardId`, and `columnId`: `src/domain/kanban.ts:46-48`.
- Admin's active project list excludes archived projects: `src/entry-points/admin.ts:48-50`.
- `archiveProject()` tells users cards remain stored but are hidden from active board and appointment views, then only sets `project.archived = true`: `src/entry-points/admin.ts:248-253`.
- Appointment `activeProjects()` correctly filters `!project.archived`: `src/entry-points/appointment-details.ts:223-224`.
- Appointment create-linked-card flow is already active-project guarded through project selection and handler lookup: `src/entry-points/appointment-details.ts:76-80`, `src/entry-points/appointment-details.ts:176-203`.
- Appointment linked-card display uses `cardsForAppointment()`, which calls `activeCards()` and then filters only by appointment context: `src/entry-points/appointment-details.ts:243-244`.
- Appointment `activeCards()` currently filters only `!card.archived`: `src/entry-points/appointment-details.ts:239-240`.
- The link-existing selector is built from `activeCards().filter((card) => !card.churchToolsContext)`: `src/entry-points/appointment-details.ts:81-82`.
- `linkExistingCard()` finds by card id and does not validate card/project activity before setting `churchToolsContext`: `src/entry-points/appointment-details.ts:207-214`.
- Main board avoids the same leak by selecting only non-archived projects before deriving board columns/cards: `src/entry-points/main.ts:46-48`, `src/entry-points/main.ts:90-95`, `src/entry-points/main.ts:103`.

### I2 — Done-column and `completedAt` synchronization

- `KanbanColumn.isDoneColumn` and `Card.completedAt` are separate persisted fields: `src/domain/kanban.ts:27-34`, `src/domain/kanban.ts:40-59`.
- Seed data marks only the default `Done` column as done and gives the welcome card `completedAt: null`: `src/services/kanban-storage.ts:99-147`.
- Admin-created project columns follow the same default-column convention: `src/entry-points/admin.ts:223-227`.
- Admin-added custom columns start with `isDoneColumn: false`: `src/entry-points/admin.ts:256-262`.
- Admin `updateColumn()` reads the checkbox, clears sibling `isDoneColumn` flags when checked, sets the edited column flag, and persists: `src/entry-points/admin.ts:265-274`.
- That admin path only mutates `data.columns`; it does not inspect or update `data.cards`: `src/entry-points/admin.ts:265-274`.
- Main board completed stats derive from current column membership, not `completedAt`: `src/entry-points/main.ts:94-95`, `src/entry-points/main.ts:115-118`.
- Main board movement is the only path that currently sets/clears `completedAt` based on the target column: `src/entry-points/main.ts:271-280`.
- Storage normalization preserves arrays/defaults but does not enforce done-column uniqueness or card completion timestamps: `src/services/kanban-storage.ts:160-184`.
- Admin `normalizeBoardReferences()` only rebuilds `board.columnIds` from column ownership: `src/entry-points/admin.ts:314-321`.

## Code References

- `.rpiv/artifacts/reviews/2026-05-23_15-31-28_modified.md:23-72` — review findings I1/I2.
- `src/domain/kanban.ts:10-16` — `Project.archived`.
- `src/domain/kanban.ts:27-34` — `KanbanColumn.isDoneColumn`.
- `src/domain/kanban.ts:40-59` — `Card` ownership, archive, and completion fields.
- `src/domain/kanban.ts:66-72` — shared `KanbanData` graph.
- `src/entry-points/admin.ts:48-50` — admin active-project filter.
- `src/entry-points/admin.ts:223-227` — default project/board/column creation.
- `src/entry-points/admin.ts:248-253` — project archive behavior and user-facing promise.
- `src/entry-points/admin.ts:256-274` — column add/edit and done-column flag mutation.
- `src/entry-points/admin.ts:314-321` — board reference normalization.
- `src/entry-points/appointment-details.ts:76-82` — appointment render derives active projects, linked cards, and unlinked cards.
- `src/entry-points/appointment-details.ts:130-148` — linked/existing card rendering.
- `src/entry-points/appointment-details.ts:176-214` — create/link appointment card handlers.
- `src/entry-points/appointment-details.ts:223-244` — appointment helper selectors.
- `src/entry-points/main.ts:46-62` — main active-project, board-column, and card selectors.
- `src/entry-points/main.ts:90-122` — board stats including completed count.
- `src/entry-points/main.ts:271-280` — card movement and `completedAt` update.
- `src/services/kanban-storage.ts:35-78` — load/save normalization boundaries.
- `src/services/kanban-storage.ts:99-147` — seed default columns/cards.
- `src/services/kanban-storage.ts:160-184` — normalization behavior.

## Recommended Direction

1. Update appointment card activity semantics so active cards require both `!card.archived` and an existing non-archived owning project. This fixes linked-card display and link-existing eligibility through one narrow selector.
2. Keep create-linked-card active-project guards in place; optionally harden `linkExistingCard()` by ensuring selected cards are from the filtered active-card set before linking.
3. Update admin done-column editing so changed done-column flags reconcile cards on the same board before persist: cards now in a done column should receive `completedAt` if missing, and cards no longer in a done column should have `completedAt` cleared.
4. Preserve existing render/handler lifecycle and escaping patterns while touching entry points.
5. Validate all three entry points together after fixes.

## Historical Context

- `.rpiv/artifacts/plans/kanban-project-management-extension.md` — original Kanban product plan.
- `.rpiv/artifacts/designs/2026-05-23_13-27-53_preline-ui-adoption.md` — UI adoption design notes identify persistence/domain/selectors/handler logic as load-bearing.
- `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md` — earlier Kanban validation artifact.
- `.rpiv/artifacts/validation/2026-05-22_14-22-18_rpiv-next-review-fixes.md` — prior review-fix validation cycle.

## Precedents & Lessons

- Commit `771616d` added the Kanban project management extension across domain, storage, all three entry points, UI, docs, and manifest. Follow-up `712940e` touched all three entry points again, showing cross-entry-point changes need integrated validation.
- Commit `712940e` polished Kanban validation/build workflow after initial landing; no searched follow-up fixes were found afterward. Lesson: build validation and review findings should route back to fixes before final review.
- Commit `233dc38` initialized entry-point structure; later Kanban changes replaced scaffold behavior with shared domain/storage. Lesson: preserve render/handler attachment contracts while changing selector behavior.

## Open Questions

None. Review fixes can proceed with the safe defaults recorded in Developer Context.

## Verification Notes

- Run a build that covers all entry points, preferably `npm run build:simple` or the narrowest repository-supported build command that exercises `main`, `admin`, and `appointment-details`.
- Manually/through code inspection verify archived project cards no longer appear in appointment linked-card or link-existing-card lists.
- Verify admin done-column reconfiguration updates `completedAt` consistently with the board's current done-column membership.
