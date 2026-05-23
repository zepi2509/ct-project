---
date: 2026-05-23T15:57:15+0200
author: Noah Zepner
commit: 10c0ba3
branch: entry-points
repository: ct-project
plan: .rpiv/artifacts/plans/2026-05-23_15-56-02_review-fixes-archived-projects-completion-sync.md
status: passed
tags: [validation, kanban, review-fixes]
last_updated: 2026-05-23T15:57:15+0200
last_updated_by: Noah Zepner
---

# Validation: Review Fixes — Archived Projects and Completion Sync

## Summary

Validation passed for the two-phase review-fix plan. The implementation addresses the review findings by tightening appointment active-card filtering and reconciling `completedAt` after admin done-column edits.

## Scope Validated

- Phase 1: Appointment archived-project filtering in `src/entry-points/appointment-details.ts`.
- Phase 2: Admin done-column completion reconciliation in `src/entry-points/admin.ts`.

## Automated Verification

### `npm run build:simple`

Status: passed

```text
> churchtools-projects@0.0.1 build:simple
> node scripts/build-mode.js simple

> churchtools-projects@0.0.1 build
> tsc && vite build

Building in simple mode for key: churchtools-projects
vite v7.2.2 building client environment for production...
✓ 46 modules transformed.
dist/extension.es.js  262.11 kB │ gzip: 64.30 kB
✓ built in 891ms
✓ Copied manifest.json to dist/
```

## Manual / Code Inspection Verification

- Appointment `activeCards()` now builds active project ids and excludes cards whose owning project is archived.
- Appointment linked-card lists and link-existing options both use `activeCards()`, so archived-project cards are hidden from both surfaces.
- `linkExistingCard()` now selects from `activeCards()` and requires the card to still be unlinked before applying appointment context.
- Admin `updateColumn()` now calls `reconcileCompletedCards(column.boardId)` after done-column flags are updated.
- `reconcileCompletedCards()` scans only cards on the affected board, preserves existing timestamps for cards that remain completed, sets a timestamp for cards newly in a done column, clears timestamps for cards no longer in a done column, and leaves other boards untouched.

## Result

Passed. Ready for post-validation code review.
