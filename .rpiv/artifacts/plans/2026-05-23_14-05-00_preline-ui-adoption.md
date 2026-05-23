---
date: 2026-05-23T14:05:00+0200
author: Noah Zepner
commit: 10c0ba3
branch: entry-points
repository: ct-project
topic: "Preline UI adoption"
tags: [plan, kanban-ui, preline, tailwind, vite]
status: implemented
parent: .rpiv/artifacts/designs/2026-05-23_13-27-53_preline-ui-adoption.md
last_updated: 2026-05-23T15:21:25+0200
last_updated_by: Noah Zepner
last_updated_note: "Revised implementation direction from Preline JS to DaisyUI CSS-only styling"
---

# Plan: Preline UI adoption

## Source Design
`.rpiv/artifacts/designs/2026-05-23_13-27-53_preline-ui-adoption.md`

## Goal
Adopt bundled Tailwind v4 and Preline UI across the ChurchTools Projects extension while preserving persistence, selectors, handlers, escaping, entry-point exports, and build modes.

## Phase 1: Build assets and Preline init foundation
**Slice**: Design Slice 1
**Files**: `package.json`, `package-lock.json`, `vite.config.ts`, `src/index.ts`, `src/ui/preline.css`, `src/ui/preline.ts`

### Steps
1. Add Preline/Tailwind dependencies and run `npm install`.
2. Add Tailwind Vite plugin while preserving simple/advanced library build and manifest copy.
3. Add inline CSS entry and runtime helper using `preline/non-auto` limited to dropdown/select/tabs/overlay.
4. Inject styles once from `src/index.ts` without changing public exports.

### Success Criteria
- `package-lock.json` includes Preline, Tailwind, `@tailwindcss/vite`, and `@tailwindcss/forms`.
- Type checking accepts `preline/non-auto` and `./preline.css?inline`.
- Simple build reaches Vite bundling with Tailwind plugin enabled.
- Manifest copy behavior remains intact.

## Phase 2: Shared shell and status primitives
**Slice**: Design Slice 2
**Files**: `src/ui/status.ts`

### Steps
1. Convert shared shell/status cards to Tailwind/Preline-compatible classes.
2. Export shared input/button/panel class constants.
3. Preserve scoped focus, disabled, responsive, and escape helpers.

### Success Criteria
- Type checking accepts existing and new status exports.
- `escapeHtml` remains exported.
- `renderPageShell()` wraps pages in `.ct-projects-shell`.
- `renderUiStyles()` keeps `.ct-projects-shell`, `.ct-projects-panel`, and `.ct-projects-responsive-grid` rules.
- `renderStatusCard()` escapes message and detail.

## Phase 3: Main board Preline restyle
**Slice**: Design Slice 3
**Files**: `src/entry-points/main.ts`

### Steps
1. Add `mountPreline` and shared class imports.
2. Route every render branch through `setHtml()` before attaching handlers.
3. Restyle board controls, columns, cards, labels, and actions with Tailwind classes.
4. Preserve selectors, drag/drop, movement, edit, archive, create, and persistence logic.

### Success Criteria
- Type checking accepts main board imports.
- `mountPreline(element)` is reachable through `setHtml()`.
- Selectors `#project-select`, `#create-card-form`, `#new-card-title`, `[data-card-id]`, `[data-column-id]`, and `[data-action]` remain present.
- Existing card flows and escaping remain intact.

## Phase 4: Appointment panel Preline restyle
**Slice**: Design Slice 4
**Files**: `src/entry-points/appointment-details.ts`

### Steps
1. Add `mountPreline` and shared class imports.
2. Route loading/error/disabled/no-context/active states through `setPanelHtml()`.
3. Restyle linked card creation, existing card linking, linked cards, and metadata panel.
4. Preserve selectors, native reads, contextual link metadata, storage save, and rerender flow.

### Success Criteria
- Type checking accepts appointment panel imports.
- `mountPreline(element)` is reachable through `setPanelHtml()`.
- Selectors `#create-linked-card`, `#new-card-title`, `#project-select`, `#link-existing-card`, and `#existing-card-select` remain present.
- Appointment/card/project/metadata values remain escaped.

## Phase 5: Admin settings Preline restyle and final checks
**Slice**: Design Slice 5
**Files**: `src/entry-points/admin.ts`

### Steps
1. Add `mountPreline` and shared class imports.
2. Route loading/error/empty/active states through `setHtml()`.
3. Restyle integrations, project, column, and label panels.
4. Preserve selectors, native reads, storage normalization, notification emit, confirmations, and escaping.
5. Run final simple and advanced validation builds.

### Success Criteria
- Type checking accepts admin imports.
- `mountPreline(element)` is reachable through `setHtml()`.
- Selectors `#context-toggle`, `#project-select`, `#project-form`, `#new-project`, `#archive-project`, `#column-form`, `[data-column-id]`, `[data-action]`, `#label-form`, and `[data-label-id]` remain present.
- Context toggle, project, column, and label flows still persist and notify as before.
- `npm run build:simple` passes.
- `npm run build:advanced` passes.

## Validation Commands
- `npm run build:simple`
- `npm run build:advanced`

## Implementation Notes
- Superseded by the DaisyUI repair follow-up below. The original Preline JS implementation built successfully but did not work reliably in the embedded ChurchTools extension model.

## Follow-up Revision 2026-05-23T15:21:25+0200 — Switch from Preline to DaisyUI

### Reason
The full Preline JS approach proved too fragile for the ChurchTools extension model because it required global Preline initialization/cleanup and advanced select behavior while the extension rerenders owned DOM via `innerHTML` and reads native form controls directly.

### Revised Direction
- Replace `preline` with `daisyui`.
- Keep Tailwind v4 and the Vite Tailwind plugin.
- Use DaisyUI component classes (`btn`, `input`, `card`, etc.) through shared class constants in `src/ui/status.ts`.
- Replace `src/ui/preline.css` / `src/ui/preline.ts` with `src/ui/daisy.css` / `src/ui/daisy.ts`.
- Keep the runtime inline CSS injection pattern so ChurchTools does not need to load a separate stylesheet.
- Replace `mountPreline()` calls with `mountDaisy()`, which only ensures styles are injected and has no JS component lifecycle.

### Updated Success Criteria
- `package-lock.json` includes `daisyui` and no longer includes `preline`.
- `npm run build:simple` passes.
- `npm run build:advanced` passes.
- Grep finds no Preline references in `src`, `package.json`, or `vite.config.ts`.
- Main board, appointment panel, and admin settings keep their existing selectors, native value reads, persistence flows, and escaping.
- Manual embedded-host QA verifies DaisyUI styling and checks for CSS leakage.

### Validation Artifact
- `.rpiv/artifacts/validation/2026-05-23_15-21-25_daisyui-repair.md`
