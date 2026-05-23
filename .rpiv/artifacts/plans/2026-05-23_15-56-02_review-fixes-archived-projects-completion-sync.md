---
date: 2026-05-23T15:56:02+0200
author: Noah Zepner
commit: 10c0ba3
branch: entry-points
repository: ct-project
topic: "Review fixes: archived project appointment filtering and completion sync"
tags: [plan, implementation, kanban, review-fixes]
status: complete
parent: .rpiv/artifacts/research/2026-05-23_15-55-00_review-fixes-archived-projects-completion-sync.md
phase_count: 2
unresolved_phase_count: 0
last_updated: 2026-05-23T15:56:02+0200
last_updated_by: Noah Zepner
---

# Review Fixes: Archived Projects and Completion Sync Implementation Plan

## Overview

Implement the two important findings from `.rpiv/artifacts/reviews/2026-05-23_15-31-28_modified.md`. Keep the existing Kanban data model and entry-point render lifecycle intact while tightening selectors/mutation boundaries.

## Requirements

- Archived project cards must not appear in appointment linked-card lists.
- Archived project cards must not be offered in appointment "link existing card" lists.
- Link-existing handler must not link a stale/invalid card outside the active-card selector.
- Admin done-column changes must reconcile `Card.completedAt` for cards on the affected board.
- Preserve existing persistence schema and UI render/handler patterns.

## Current State Analysis

### Key Discoveries

- Admin promises archived project cards are hidden from appointment views but only sets `project.archived = true`: `src/entry-points/admin.ts:248-253`.
- Appointment `activeCards()` filters only `!card.archived`: `src/entry-points/appointment-details.ts:239-240`.
- Appointment linked-card display and link-existing options both depend on `activeCards()`: `src/entry-points/appointment-details.ts:81-82`, `src/entry-points/appointment-details.ts:243-244`.
- Admin `updateColumn()` mutates done-column flags without touching cards: `src/entry-points/admin.ts:265-274`.
- Main card movement is the only current `completedAt` reconciliation point: `src/entry-points/main.ts:271-280`.

## Desired End State

```ts
// Appointment details considers a card active only if both card and project are active.
activeCards().every((card) => !card.archived && !projectForCard(card)?.archived);

// Admin done-column edits leave cards consistent with current done-column membership.
card.completedAt === (doneColumnIds.has(card.columnId) ? existingOrNewTimestamp : null);
```

## What We're NOT Doing

- No persistence schema changes.
- No cascading project archival into `Card.archived`.
- No broad storage normalization or migration of all saved data.
- No replacement of `innerHTML` render structure in this fix.

## Decisions

### Filter archived-project cards at the appointment selector boundary

Decision: update appointment `activeCards()` and handler validation so appointment surfaces inherit one active-card definition. Evidence: both linked-card display and existing-card selector already flow through `activeCards()`.

### Reconcile completion timestamps during admin done-column mutation

Decision: update admin `updateColumn()` to reconcile cards for the affected board after `isDoneColumn` changes. Evidence: admin is the mutation boundary that changes done-column meaning; main movement already reconciles `completedAt` on card moves.

## Phase 1: Appointment archived-project filtering

### Overview

Modify appointment details only. This phase is independent of Phase 2.

### Changes Required:

#### 1. `src/entry-points/appointment-details.ts`

**File**: `src/entry-points/appointment-details.ts`
**Changes**: MODIFY — make `activeCards()` require active owning projects and make `linkExistingCard()` select from active unlinked cards.

```ts
// Implement active project ownership filtering for appointment cards.
```

### Success Criteria:

#### Automated Verification:

- `npm run build:simple` succeeds.

#### Manual Verification:

- Cards whose `projectId` belongs to an archived project do not render as linked appointment cards.
- Cards whose `projectId` belongs to an archived project do not appear in the link-existing dropdown.
- Submitting link-existing cannot link a card excluded by the active-card selector.

## Phase 2: Admin done-column completion reconciliation

### Overview

Modify admin column editing only. This phase can run after or alongside Phase 1, but should be validated with both entry-point changes present.

### Changes Required:

#### 1. `src/entry-points/admin.ts`

**File**: `src/entry-points/admin.ts`
**Changes**: MODIFY — after done-column flags change, reconcile cards on the affected board so `completedAt` matches current done-column membership.

```ts
// Implement board-local completedAt reconciliation after done-column updates.
```

### Success Criteria:

#### Automated Verification:

- `npm run build:simple` succeeds.

#### Manual Verification:

- Selecting a new done column sets `completedAt` for cards already in that column if missing.
- Cards in columns that are no longer done have `completedAt` cleared.
- Cards on other boards are unchanged.

## Ordering Constraints

- Phase 1 and Phase 2 touch separate entry points and are logically independent.
- Validation should run after both phases because the review finding spans all Kanban entry points.

## Verification Notes

- Run `npm run build:simple` as the narrow build covering entry-point TypeScript and Vite output.
- If available, run any broader Kanban build/package command after simple build passes.

## Performance Considerations

- Appointment filtering uses in-memory arrays already loaded for render; use a `Set` of active project ids to avoid repeated project lookup.
- Admin reconciliation scans cards only for the affected board during a column edit.

## Migration Notes

No schema migration. Reconciliation happens on future admin done-column edits.

## Pattern References

- Main active project boundary: `src/entry-points/main.ts:46-48`.
- Main movement completion reconciliation: `src/entry-points/main.ts:271-280`.
- Admin persistence boundary: `src/entry-points/admin.ts:35-38`.

## Developer Context

- Auto mode assumed approval for safe review-fix defaults: filter appointment cards by active project and reconcile `completedAt` on admin done-column edits.

## References

- Research: `.rpiv/artifacts/research/2026-05-23_15-55-00_review-fixes-archived-projects-completion-sync.md`
- Review: `.rpiv/artifacts/reviews/2026-05-23_15-31-28_modified.md`

## Plan History

- Phase 1 — completed — implemented appointment active-project filtering and guarded link-existing handler.
- Phase 2 — completed — implemented board-local completion reconciliation after done-column edits.
