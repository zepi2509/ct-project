---
date: 2026-05-23T17:29:47+0200
author: Noah Zepner
commit: 941deb3
branch: entry-points
repository: ct-project
topic: "Production-ready UI/UX lightweight helper layer"
tags: [plan, ui, ux, entry-points, daisyui]
status: ready
parent: ".rpiv/artifacts/designs/2026-05-23_17-25-46_production-ready-ui-ux-layer.md"
last_updated: 2026-05-23T17:29:47+0200
last_updated_by: Noah Zepner
---

# Production-ready UI/UX lightweight helper layer Implementation Plan

## Overview
Implement the design from `.rpiv/artifacts/designs/2026-05-23_17-25-46_production-ready-ui-ux-layer.md`: add pure string-rendered UI helpers under `src/ui/`, then apply them in 1:1 inherited phases across main board, admin, and appointment details surfaces.

## Desired End State
All user-facing entry points share cohesive UI primitives. Main card archive/edit and admin destructive actions use in-page UI rather than browser-native prompt/confirm seams, while preserving the existing ChurchTools `EntryPoint(context.element)` contract, storage paths, selector binding, and DaisyUI style injection.

## What We're NOT Doing
- No React/Preact/Lit/Web Components runtime.
- No new ChurchTools platform/schema contract.
- No persisted UI preference schema.

## Phase 1: Shared UI primitives

### Overview
Add `src/ui/components.ts` and expand scoped UI styles in `src/ui/status.ts`.

### Changes Required:

#### 1. Shared component helpers
**File**: `src/ui/components.ts`
**Changes**: Add pure string-rendered helpers for panels, fields, selects, action buttons, stats, empty states, and confirm dialogs.

```ts
// Use the full implementation from design Architecture: `src/ui/components.ts — NEW`.
```

#### 2. Scoped styles
**File**: `src/ui/status.ts`
**Changes**: Extend `renderUiStyles()` with dialog, textarea focus, and screen-reader utility styles while preserving existing exports.

```ts
// Replace `renderUiStyles()` with the modified implementation from design Architecture: `src/ui/status.ts:27-103 — MODIFY`.
```

### Success Criteria:

#### Automated Verification:
- [x] TypeScript accepts the new helper module: `npm run build:simple` reaches Vite bundling without `src/ui/components.ts` type errors.
- [x] Grep verifies no DOM mutation in component helpers: `grep -n "innerHTML\|querySelector\|addEventListener" src/ui/components.ts` returns no matches.
- [x] Grep verifies dialog CSS is scoped: `grep -n "ct-projects-dialog" src/ui/status.ts` returns dialog rules.

#### Manual Verification:
- [ ] Review `src/ui/components.ts` and confirm every dynamic text value is passed through `escapeHtml()` unless intentionally raw child HTML.
- [ ] Confirm helpers return strings only and do not import entry points, storage, or ChurchTools APIs.

---

## Phase 2: Board shell and card archive confirm

### Overview
Apply shared board primitives and replace the main card archive browser confirm with an in-page confirmation dialog.

### Changes Required:

#### 1. Main board confirm state and helpers
**File**: `src/entry-points/main.ts`
**Changes**: Import only `renderConfirmDialog` and `renderStats` from `../ui/components` in this phase, add local `BoardDialog` state, render `renderBoardDialog()`, bind dialog actions after render, and route archive through `archiveCard()`.

```ts
// Apply the Phase 2 parts from design Architecture: `src/entry-points/main.ts:1-318 — MODIFY`.
```

### Success Criteria:

#### Automated Verification:
- [x] `npm run build:simple` passes after adding the board dialog state and archive confirm path.
- [x] Grep verifies native archive confirm is gone: `grep -n "confirm(.*Archive card" src/entry-points/main.ts` returns no matches.
- [x] Grep verifies the new archive path still calls reorder persistence: `grep -n "persist(reorderAll(data))" src/entry-points/main.ts` returns the archive save path.

#### Manual Verification:
- [ ] Clicking Archive opens an in-page confirmation dialog.
- [ ] Cancel closes the dialog and leaves the card visible.
- [ ] Confirm archives the card, hides it from active board views, and preserves storage semantics.

---

## Phase 3: Main card edit form

### Overview
Replace the main card edit prompt sequence with an in-page card editor while preserving validation and mutation semantics.

### Changes Required:

#### 1. Main card editor
**File**: `src/entry-points/main.ts`
**Changes**: Add `renderCardEditor()`, bind `#card-edit-form`, route edit action to local dialog state, and replace `editCard()` prompts with `saveCardEdit()`. Add `renderField` and `renderInlineEmpty` to the `../ui/components` import in this phase, and add `primaryButtonClass` to the existing `../ui/status` import because the editor submit action uses it.

```ts
// Apply the Phase 3 card-editor parts from design Architecture: `src/entry-points/main.ts:1-318 — MODIFY`.
```

### Success Criteria:

#### Automated Verification:
- [x] `npm run build:simple` passes after replacing `editCard()` prompts with `renderCardEditor()` and `saveCardEdit()`.
- [x] Grep verifies card edit prompts are gone: `grep -n "prompt('Card title\|prompt('Description\|prompt('Assignee" src/entry-points/main.ts` returns no matches.
- [x] Grep verifies label filtering is preserved: `grep -n "labels.some((label) => label.id === id)" src/entry-points/main.ts` returns the form-save path.

#### Manual Verification:
- [ ] Clicking Edit opens an in-page card editor with title, description, assignee, due date, and labels.
- [ ] Cancel closes without mutating the card.
- [ ] Submit with blank title does not persist.
- [ ] Submit preserves nullable assignee/due-date semantics and filters labels to project labels.

---

## Phase 4: Admin polish and destructive confirmations

### Overview
Use shared admin/panel primitives and replace admin archive/delete browser confirmations with in-page confirmation dialogs.

### Changes Required:

#### 1. Admin destructive confirmation state
**File**: `src/entry-points/admin.ts`
**Changes**: Import only `renderConfirmDialog`, `renderInlineEmpty`, and `renderPanel` from `../ui/components`, add local `AdminDialog` state, render `renderAdminDialog()`, attach dialog handlers, and split destructive actions into open-dialog and confirm-mutate functions. When replacing the local `renderPanel()`, also delete the now-unused local `slugify()` helper.

```ts
// Apply the implementation from design Architecture: `src/entry-points/admin.ts:1-356 — MODIFY`.
```

### Success Criteria:

#### Automated Verification:
- [x] `npm run build:simple` passes after admin imports and confirm state are added.
- [x] Grep verifies admin browser confirms are gone: `grep -n "confirm(" src/entry-points/admin.ts` returns no matches.
- [x] Grep verifies label cleanup is preserved: `grep -n "card.labelIds = card.labelIds.filter" src/entry-points/admin.ts` returns the confirm-delete path.

#### Manual Verification:
- [ ] Archive project opens an in-page confirmation and cancel leaves project active.
- [ ] Confirm archive marks the project archived, switches active selection, and emits the saved notification.
- [ ] Delete label opens an in-page confirmation and confirm removes the label from every card using it.

---

## Phase 5: Appointment polish and final verification

### Overview
Apply shared primitives to the embedded appointment panel and run final cross-surface validation.

### Changes Required:

#### 1. Appointment embedded panel polish
**File**: `src/entry-points/appointment-details.ts`
**Changes**: Import shared helpers and use them for create-linked form, linked-card empty state, and existing-card select while preserving `setPanelHtml()` and host event subscriptions.

```ts
// Apply the implementation from design Architecture: `src/entry-points/appointment-details.ts:1-296 — MODIFY`.
```

### Success Criteria:

#### Automated Verification:
- [x] `npm run build:simple` passes.
- [x] `npm run build:advanced` passes.
- [x] Grep verifies appointment details still uses the embedded panel shell: `grep -n "ct-projects-panel" src/entry-points/appointment-details.ts` returns `setPanelHtml()`.
- [x] Grep verifies all three entry points import shared UI helpers: `grep -R "../ui/components" src/entry-points` returns `main.ts`, `admin.ts`, and `appointment-details.ts`.

#### Manual Verification:
- [ ] Appointment details renders in compact embedded mode, not the full page shell.
- [ ] Create linked card and link existing card still save and rerender.
- [ ] Loading, empty, disabled, and metadata states remain readable inside the ChurchTools dialog.
- [ ] Inspect all three entry points for host CSS leakage and responsive behavior.

---

## Testing Strategy

### Automated:
- `npm run build:simple`
- `npm run build:advanced`
- Grep checks listed in each phase.

### Manual Testing Steps:
1. Verify all three entry points render after full `innerHTML` replacement.
2. Verify Archive/Edit card workflows on the main board.
3. Verify admin project archive and label delete workflows.
4. Verify appointment create/link flows in embedded context.
5. Inspect responsive behavior and host CSS leakage.

## Performance Considerations
The helper layer is string-only and adds no runtime dependency. Dialog/edit markup increases render string size only while local state is active. Simple build still inlines registered entry points, so avoid heavyweight imports.

## Migration Notes
No persisted UI preferences or ChurchTools schema changes. If implementation later chooses custom extension schema changes, update `KanbanSettings`, `normalizeKanbanData()`, seed data, and all consumers before proceeding.

## Developer Context
Plan inherits decisions from design. Note: Design code fences contain implementable snippets and file-scoped changes rather than complete rewritten entry-point files; implement must merge them into the live files with existing imports/selectors preserved.

## Plan Review (Step 4)

_Independent post-finalization review by artifact-code-reviewer and artifact-coverage-reviewer subagents. Findings triaged at Step 5._

| source | plan-loc | codebase-loc | severity | dimension | finding | recommendation | resolution |
| --- | --- | --- | --- | --- | --- | --- | --- |
| code | Phase 2 §1 (main.ts) | tsconfig.json:18 | blocker | actionability | The proposed import adds `renderActionButton`, `renderField`, `renderInlineEmpty`, and `renderSelect` during Phase 2, but the Phase 2 snippets only use `renderConfirmDialog` and `renderStats`; `noUnusedLocals` is enabled so `npm run build:simple` will fail. | Import only the component helpers used in the current phase, then add `renderField` and `renderInlineEmpty` in Phase 3 when they are first used. | applied: Phase 2 change text now imports only `renderConfirmDialog` and `renderStats`; Phase 3 owns later editor helper imports. |
| code | Phase 3 §1 (main.ts) | src/entry-points/main.ts:6 | blocker | actionability | `renderCardEditor()` references `primaryButtonClass`, but the live `main.ts` status import does not include it and the proposed component import does not provide it. | Add `primaryButtonClass` to the existing `../ui/status` import in the Phase 3 main.ts changes. | applied: Phase 3 change text now explicitly adds `primaryButtonClass` to the status import. |
| code | Phase 4 §1 (admin.ts) | tsconfig.json:18 | blocker | actionability | The proposed admin import includes `renderActionBar`, `renderField`, and `renderSelect`, but the Phase 4 snippets do not use them; `noUnusedLocals` is enabled so the build will fail. | Remove `renderActionBar`, `renderField`, and `renderSelect` from the Phase 4 `../ui/components` import unless the slice also replaces markup with calls to them. | applied: Phase 4 change text now imports only `renderConfirmDialog`, `renderInlineEmpty`, and `renderPanel`. |
| code | Phase 4 §1 (admin.ts) | src/entry-points/admin.ts:340 | blocker | actionability | Replacing the local `renderPanel()` with the imported helper leaves the live local `slugify()` helper with no remaining call sites, and `noUnusedLocals` makes that a compile error. | Delete the local `slugify()` helper in the same Phase 4 edit that removes the local `renderPanel()`. | applied: Phase 4 change text now requires deleting the unused local `slugify()` helper. |

_Coverage review emitted no findings._

## References
- Design: `.rpiv/artifacts/designs/2026-05-23_17-25-46_production-ready-ui-ux-layer.md`
- Research: `.rpiv/artifacts/research/2026-05-23_17-14-44_production-ready-ui-ux-layer.md`
