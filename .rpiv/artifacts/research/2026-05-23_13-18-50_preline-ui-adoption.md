---
date: 2026-05-23T13:18:50+0200
author: Noah Zepner
commit: 10c0ba3
branch: entry-points
repository: ct-project
topic: "Preline UI adoption"
tags: [research, codebase, kanban-ui, preline, tailwind, vite]
status: complete
last_updated: 2026-05-23T13:18:50+0200
last_updated_by: Noah Zepner
---

# Research: Preline UI adoption

## Research Question
How should the ChurchTools Kanban extension adopt bundled Preline UI/Tailwind assets and full Preline JavaScript across all current plain TypeScript entry-point surfaces while preserving persistence, selectors, host safety, and simple/advanced Vite build modes?

## Summary
The extension currently has one Vite library entry (`src/index.ts`) and three dynamically-loadable entry points (`main`, `admin`, `appointmentDetails`). All surfaces replace their owned DOM with `element.innerHTML` and then attach handlers, so Preline JS initialization must happen after each render, not only once at runtime startup. Tailwind/Preline assets should enter through bundled npm dependencies and a CSS entry imported into the Vite graph; Preline JS should use `preline/non-auto` with a limited plugin list after each render to reduce host-page side effects. UI markup/classes can change broadly, but existing IDs/data attributes, escaping, storage flows, and build/deploy contracts are load-bearing.

## Detailed Findings

### Build and asset entry path
- `build:simple` and `build:advanced` call `scripts/build-mode.js` through `package.json:11-12`; the script only validates the mode and injects `VITE_BUILD_MODE` before running `npm run build` (`scripts/build-mode.js:5-19`).
- `npm run build` runs `tsc && vite build` (`package.json:10`), so Tailwind/Preline config and CSS imports must pass both TypeScript and Vite production builds.
- Current runtime dependencies include only `@churchtools/extension-points`; no Preline, Tailwind, PostCSS, autoprefixer, React, Vue, or Svelte dependency exists (`package.json:20-27`).
- Both simple and advanced Vite configs use `src/index.ts` as the library entry (`vite.config.ts:36`, `vite.config.ts:52`), making `src/index.ts` the safest place for a shared CSS side-effect import if assets should be available to all entry points.
- The Vite config reads `manifest.json`, derives the production base from the extension key, and copies `manifest.json` into `dist` via a `copy-manifest` plugin (`vite.config.ts:15-18`, `vite.config.ts:72`, `vite.config.ts:77-83`).

### Vite mode implications
- Simple mode emits a single ES library file and sets `inlineDynamicImports: true`, so entry-point-local imports are folded into one bundle (`vite.config.ts:32-45`).
- Advanced mode preserves dynamic imports and disables module preload, so the registry imports can become separate chunks (`vite.config.ts:48-66`, `src/entry-points/index.ts:30-38`).
- Because all three entry points share the same public loader path (`src/index.ts:26-30`, `src/lib/loaders.ts:71-101`), adding Tailwind/Preline must not rename public exports or manifest entry names.
- CSS imported from `src/index.ts` is global/shared in both modes; CSS imported only by a dynamic entry point may become chunk-local in advanced mode and still inlined into the single asset set in simple mode.

### Entry-point naming and runtime seam
- `manifest.json` maps ChurchTools main/admin/appointment extension points to entry names `main`, `admin`, and `appointmentDetails` (`manifest.json:13-14`, `manifest.json:23-24`, `manifest.json:29-30`).
- `entryPointRegistry` maps those names to dynamic imports of `./main`, `./admin`, and `./appointment-details` (`src/entry-points/index.ts:30-38`).
- The public loader reads `entryPointRegistry[name]`, imports the module, and returns its default export (`src/lib/loaders.ts:71-101`).
- Each entry point exports the render function as default at the module end (`src/entry-points/main.ts:291-292`, `src/entry-points/admin.ts:341-342`, `src/entry-points/appointment-details.ts:294-295`).

### Shared UI shell and Preline init location
- `renderUiStyles()` returns a string-only `<style>` block with `.ct-projects-shell` and `.ct-projects-panel` scoped rules (`src/ui/status.ts:9-33`).
- `renderPageShell()` also returns a string and does not receive the host `element`, so it cannot run post-render Preline initialization (`src/ui/status.ts:46-58`).
- `renderExtension()` constructs the entry-point context once and calls the entry point once; it does not participate in later rerenders (`src/lib/main.ts:102-141`).
- Main and admin should call a shared init helper after `element.innerHTML = renderPageShell(...)` and before `attachEventHandlers(...)` (`src/entry-points/main.ts:108-109`, `src/entry-points/admin.ts:93-94`).
- Appointment details should call the same helper after each `element.innerHTML` assignment and before `attachEventHandlers(...)` in the active branch (`src/entry-points/appointment-details.ts:48-66`, `src/entry-points/appointment-details.ts:78-108`).

### Main board preservation contracts
- `mainEntryPoint` owns board state, loading/error state, selected project state, and storage service initialization (`src/entry-points/main.ts:7-37`).
- The active board render emits `#project-select`, `#create-card-form`, `#new-card-title`, column articles, and card articles before replacing the DOM and attaching handlers (`src/entry-points/main.ts:86-109`).
- `renderColumn()` and `renderCard()` provide behavioral anchors: `[data-column-id]`, `[data-card-id]`, `draggable="true"`, and `data-action` values for move/edit/archive (`src/entry-points/main.ts:112-149`).
- Handler logic depends on those selectors and actions for card creation, drag/drop, column moves, ordering, editing, archiving, and persistence (`src/entry-points/main.ts:154-278`).

### Appointment details preservation contracts
- The appointment detail entry point subscribes to `appointment:changed`, updates local appointment context, and rerenders without reloading storage (`src/entry-points/appointment-details.ts:37-39`).
- The active UI emits `#create-linked-card`, `#new-card-title`, `#project-select`, `#link-existing-card`, and `#existing-card-select` before handler attachment (`src/entry-points/appointment-details.ts:78-108`, `src/entry-points/appointment-details.ts:156-165`).
- `createLinkedCard()` and `linkExistingCard()` mutate `kanbanData`, build appointment context metadata, save, and rerender (`src/entry-points/appointment-details.ts:168-213`, `src/entry-points/appointment-details.ts:239-257`).
- Preline initialization must tolerate both save-triggered rerenders and ChurchTools `appointment:changed` rerenders.

### Admin preservation contracts
- Admin persistence normalizes board references, saves data, rerenders, and emits a `notification:show` event (`src/entry-points/admin.ts:33-40`).
- The render path composes integration, project, column, and label panels before assigning `element.innerHTML` and attaching handlers (`src/entry-points/admin.ts:62-94`).
- Required selectors include `#context-toggle`, `#project-select`, `#project-form`, `#project-name`, `#project-description`, `#column-form`, `#column-name`, `#column-color`, `[data-column-id]`, `[data-field]`, `#label-form`, `#label-name`, `#label-color`, `[data-label-id]`, and relevant `[data-action]` values (`src/entry-points/admin.ts:97-207`).
- Project/column/label mutations and notifications are independent of visual markup as long as those selector contracts and handlers stay intact (`src/entry-points/admin.ts:211-315`).

### Escaping and host safety
- `escapeHtml()` escapes body and attribute-sensitive characters and is the central XSS guard for string rendering (`src/ui/status.ts:61-67`).
- `renderStatusCard()` escapes message/detail, and `renderPageShell()` escapes title/description while interpolating content raw (`src/ui/status.ts:35-58`).
- Preline conversion must preserve escaping for project/card/label/column/appointment values in option values, input values, headings, aria labels, badges, details bodies, and metadata (`src/entry-points/main.ts:92-144`, `src/entry-points/appointment-details.ts:84-151`, `src/entry-points/admin.ts:89-170`).
- Current production host safety avoids global resets; only development imports a Tailwind-like reset (`src/lib/main.ts:10-12`). Tailwind/Preline CSS must preserve a boundary around `.ct-projects-shell` / `.ct-projects-panel` where feasible.

### External Preline/Tailwind facts
- Current Preline docs use Tailwind v4-style Vite setup with `tailwindcss` and `@tailwindcss/vite`, plus `preline` from npm.
- Preline docs require CSS such as `@import "tailwindcss";`, `@import "preline/variants.css";`, and `@source "../node_modules/preline/dist/*.js";` for class discovery.
- For dynamic or replaced DOM, Preline documents `preline/non-auto` and `HSStaticMethods.autoInit(...)` after markup is inserted.
- Preline `autoInit()` is document-wide; collection-limited init or manual instances reduce host-page side effects. The developer selected the `preline/non-auto` limited-plugin path during research.
- Sources: https://tailwindcss.com/docs/installation/using-vite, https://preline.co/docs/frameworks-html-vite.html, https://preline.co/docs/guides/html-vite.html, https://preline.co/docs/preline-javascript.html, https://preline.co/docs/themes.html, https://registry.npmjs.org/preline/latest

## Code References
- `package.json:6-27` — Build scripts and current dependency blocks.
- `scripts/build-mode.js:5-19` — Cross-platform simple/advanced build mode injection.
- `vite.config.ts:15-18` — Reads manifest and extension key.
- `vite.config.ts:32-45` — Simple single-bundle config with `inlineDynamicImports`.
- `vite.config.ts:48-66` — Advanced chunked config.
- `vite.config.ts:72-83` — Production base selection and manifest copy plugin.
- `src/index.ts:16-30` — Public API exports and loader surface.
- `src/lib/loaders.ts:71-101` — Entry-point name resolution and dynamic import.
- `src/lib/main.ts:102-141` — ChurchTools render context creation and one-time entry invocation.
- `src/entry-points/index.ts:30-38` — Entry point registry.
- `src/ui/status.ts:9-67` — Shared style string, shell/status rendering, escaping.
- `src/entry-points/main.ts:63-278` — Main board render, handlers, and persistence flows.
- `src/entry-points/appointment-details.ts:37-257` — Appointment rerenders, forms, linking, and context metadata.
- `src/entry-points/admin.ts:33-315` — Admin rendering, selectors, persistence, notifications.
- `manifest.json:11-34` — ChurchTools extension-point to entry-name mappings.

## Integration Points

### Inbound References
- `manifest.json:13-14` — ChurchTools main extension point loads entry point `main`.
- `manifest.json:23-24` — ChurchTools admin extension point loads entry point `admin`.
- `manifest.json:29-30` — ChurchTools appointment detail extension point loads entry point `appointmentDetails`.
- `src/lib/loaders.ts:71-101` — Public loader resolves those names to default exports.
- `src/lib/main.ts:129-141` — Runtime passes `element`, `KEY`, data, and event bus into the entry point.

### Outbound Dependencies
- `src/entry-points/main.ts:4` — Main board persists via `KanbanStorageService`.
- `src/entry-points/admin.ts:5` — Admin persists via `KanbanStorageService`.
- `src/entry-points/appointment-details.ts:4` — Appointment panel persists via `KanbanStorageService`.
- `src/entry-points/main.ts:5`, `src/entry-points/admin.ts:6`, `src/entry-points/appointment-details.ts:5` — Surfaces use shared status/shell/escaping utilities.
- Future dependency: `preline/non-auto` should be imported by a shared UI init helper; Tailwind CSS should be imported into the Vite graph once.

### Infrastructure Wiring
- `package.json:10-12` — Required build validation scripts.
- `scripts/build-mode.js:14-19` — Build mode environment selection.
- `vite.config.ts:36`, `vite.config.ts:52` — Library entry remains `src/index.ts`.
- `vite.config.ts:77-83` — Manifest copied after bundle.
- Future wiring: Tailwind v4 Vite plugin/config and CSS entry import must be added without changing public exports.

## Architecture Insights
- Preline initialization belongs in a shared helper callable from each entry point after DOM replacement, not in `renderPageShell()` or `renderExtension()`.
- The safest design is a `preline/non-auto` integration with collection-limited `autoInit([...])`, called after every `innerHTML` assignment that renders Preline markup.
- Visual classes and structure can change, but behavioral selectors and `data-action` values are the compatibility contract for existing TypeScript handlers.
- Tailwind/Preline CSS has a higher host-leak risk than current inline styles; prefixing/scoping strategy must be designed before implementation.
- Avoid introducing framework-level state or persistence changes; all current mutations flow through existing services and handlers.

## Precedents & Lessons
3 similar past changes analyzed.

### Precedent: Kanban UI polish plus build/deploy script hardening
**Commit(s)**: `712940e` — "Polish Kanban validation workflow" (2026-05-22)
**Blast radius**: 10 files across 5 layers
  renderer/ — restyled `main`, `admin`, `appointment-details`, and shared `status.ts`
  build/ — added cross-platform `scripts/build-mode.js` and `scripts/clean.js`
  package/ — rewired build/deploy scripts in `package.json`
  docs/ — updated README build/entry-point notes
  artifacts/ — added Phase 5 validation report

**Follow-up fixes**:
- None found after `712940e` on the target UI/build paths.

**Lessons from docs**:
- `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md` — previous UI polish still left manual QA for all three entry points and packaging; automated builds passing was not enough.
- `.rpiv/artifacts/discover/2026-05-23_13-08-18_preline-ui-adoption.md` — full Preline JS was chosen despite `innerHTML` rerender lifecycle complexity; repeated init must not duplicate handlers or throw.

**Takeaway**: Treat Preline adoption as UI polish plus build-system work, and validate every build mode plus all entry-point rerender paths.

### Precedent: Kanban project management extension across all entry points
**Commit(s)**: `771616d` — "Add Kanban project management extension" (2026-05-22)
**Blast radius**: 14 files across 6 layers
  renderer/ — large rewrites to `main.ts`, `admin.ts`, `appointment-details.ts`, new `status.ts`
  domain/ — added Kanban domain model
  service/ — added storage service
  runtime/ — updated extension runtime wiring
  package/ — package/package-lock changes
  docs/metadata/ — README, manifest, index updates

**Follow-up fixes**:
- `712940e` — "Polish Kanban validation workflow" (2026-05-22) — Windows-incompatible build scripts, deployment cleanup, stale ZIP packaging, and UI accessibility/polish gaps needed same-day correction.

**Lessons from docs**:
- `.rpiv/artifacts/plans/kanban-project-management-extension.md` — all three surfaces were planned separately; first release success required main board, admin config, appointment details, persistence, and build success.
- `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md` — cross-platform build scripts and packaging behavior broke late, during polish/validation.

**Takeaway**: Restyling all entry points can hide build/deploy regressions; include Windows-safe scripts and packaging checks in the plan.

### Precedent: Entry-point architecture and Vite build modes initialized
**Commit(s)**: `233dc38` — "Initialize entry-points" (2026-05-20)
**Blast radius**: 46 files across 8 layers
  build/ — introduced `vite.config.ts`, legacy config, simple/advanced build modes
  package/ — package scripts and lockfile
  entry-points/ — added main/admin/appointment entry-point scaffolds
  runtime/ — loaders, event bus, extension runtime
  manifest/ — entry-point metadata
  docs/ — build, entry-point, manifest, API docs
  utils/ — KV store/reset styles/types
  test/ — extension point test data/docs

**Follow-up fixes**:
- `712940e` — "Polish Kanban validation workflow" (2026-05-22) — initial shell-style scripts later needed cross-platform replacements.

**Lessons from docs**:
- `.rpiv/artifacts/plans/kanban-project-management-extension.md` — entry-point branch is the foundation; build success and all three entry points loading are explicit success criteria.
- `.rpiv/artifacts/discover/2026-05-23_13-08-18_preline-ui-adoption.md` — current UI remains plain TypeScript `innerHTML` rendering with no Tailwind/Preline dependency in `package.json`.

**Takeaway**: Changing Vite/package wiring for Tailwind/Preline should preserve both simple and advanced extension build modes.

### Composite Lessons
- Validate `npm run build:simple`, `npm run build:advanced`, deploy/package flow, and all three entry points together; prior UI/build work failed on cross-platform scripts and packaging.
- Preline JS must be initialized through a shared, repeat-safe seam after each `innerHTML` render.
- Keep Tailwind/Preline assets bundled via Vite and scoped/safe for the ChurchTools host page; avoid CDN or global style leakage.

## Historical Context (from `.rpiv/artifacts/`)
- `.rpiv/artifacts/discover/2026-05-23_13-08-18_preline-ui-adoption.md` — FRD for this Preline adoption cycle.
- `.rpiv/artifacts/plans/kanban-project-management-extension.md` — current product plan for the Kanban extension.
- `.rpiv/artifacts/validation/kanban-project-management-extension-phase-5.md` — validation context for the current Kanban extension baseline.

## Developer Context
**Q (discover: Problem framing): For adopting Preline UI, what problem are you solving and who hits it?**
A: End-user UX.

**Q (discover: Adoption shape): From the probe, the board is plain TypeScript with `element.innerHTML` rerenders and inline styles (`src/entry-points/main.ts:63-109`, `src/ui/status.ts:9-31`), with no Tailwind/Preline dependency (`package.json:20-27`). What Preline adoption shape should this cycle target?**
A: Full Preline JS.

**Q (discover: Surface scope): For the Full Preline JS adoption, which user-facing surfaces are in scope for this cycle?**
A: All surfaces.

**Q (discover: Asset delivery): How should Preline/Tailwind assets be delivered in the ChurchTools extension?**
A: Bundle assets.

**Q (discover: Pre-resolved codebase evidence): Pre-resolved from codebase evidence — current UI is inline/string-rendered with shared scoped styles and no UI-library dependency.**
A: Confirmed by probe and accepted into FRD constraints.

**Q (`src/entry-points/main.ts:108-109`, `src/entry-points/admin.ts:93-94`, `src/entry-points/appointment-details.ts:78-108`): DOM is replaced before local handlers attach, while Preline docs say `HSStaticMethods.autoInit()` is document-wide. Which init pattern should research/design carry forward?**
A: Non-auto limited — import `preline/non-auto` and call selected plugin init after each render.

## Related Research
- None.

## Open Questions
- None.
