---
date: 2026-05-23T17:14:44+0200
author: Noah Zepner
commit: 941deb3
branch: entry-points
repository: ct-project
topic: "Production-ready UI/UX lightweight helper layer"
tags: [research, codebase, ui, ux, entry-points, daisyui]
status: complete
last_updated: 2026-05-23T17:14:44+0200
last_updated_by: Noah Zepner
---

# Research: Production-ready UI/UX lightweight helper layer

## Research Question
How should this codebase introduce a lightweight UI helper/component layer under `src/ui/` that preserves the ChurchTools `EntryPoint` mount contract, improves shared primitives across `main`, `admin`, and `appointmentDetails`, and stages production-ready workflow improvements without breaking persistence, build modes, or ChurchTools platform boundaries?

## Developer Context
**Q (discover: User scope): For “create a good UI/UX now that the basics are tested,” what problem are you solving and who hits it most today?**  
A: All users.

**Q (discover: Architecture direction): Keep the current DaisyUI + template-string architecture and polish all three surfaces, or introduce a new UI layer?**  
A: New UI layer.

**Q (discover: UI layer shape): Which tradeoff should the FRD optimize for?**  
A: Component helpers.

**Q (discover: Primary UX goal): What should this increment primarily improve?**  
A: Cohesion clarity.

**Q (discover: Visible scope): Which visible outcomes are in scope?**  
A: Shared primitives, board polish, admin polish, appointment polish.

**Q (discover: Workflow flexibility): What should this pass explicitly not do?**  
A: Allow workflow changes.

**Q (discover: Data/schema boundary): Should data/persistence schema changes be off-limits?**  
A: Custom schema yes but not the ChurchTools schema.

**Q (research: UX seam): Which browser-native workflow replacement should the first UI workflow prioritize?**  
A: All staged — plan a sequence: confirm primitive first, then card edit, then admin destructive actions.

## Summary
The safest path is a lightweight string-rendering UI helper layer under `src/ui/` that grows from the existing `renderUiStyles()`, `renderStatusCard()`, `renderPageShell()`, shared class constants, and `escapeHtml()` surface. The helper layer must preserve the public `EntryPoint(context)` contract, the dynamic entry registry, `context.element` mounting, full `innerHTML` rerenders, and post-render event binding. Workflow polish should be staged: first add a shared confirm/action-feedback primitive on a small complete path, then replace the main card edit prompt flow, then apply the destructive-action pattern in admin.

## Detailed Findings

### Entry-point and mount contract
- `EntryPoint<TData>` is the public function contract and accepts `ExtensionContext<TData>` (`src/types/extension.ts:107-109`).
- `ExtensionContext.element` is the direct host-provided mount target (`src/types/extension.ts:15`).
- `renderExtension()` locates the DOM element, creates the context, calls the entry point, captures optional cleanup, and returns an `ExtensionInstance` (`src/lib/main.ts:104-165`).
- The registry exposes `admin`, `main`, and `appointmentDetails` through dynamic imports (`src/entry-points/index.ts:30-38`).
- Public exports expose `renderExtension`, `KEY`, types, and loader helpers (`src/index.ts:12-25`).
- Current entry points all replace the mount element HTML directly: main (`src/entry-points/main.ts:41-43`), admin (`src/entry-points/admin.ts:43-46`), appointment (`src/entry-points/appointment-details.ts:47-50`).

### Existing UI primitive surface
- `renderUiStyles()` scopes custom CSS under `.ct-projects-shell` and `.ct-projects-panel`, including disabled states, focus-visible outlines, responsive grids, card lift, and board scrollbars (`src/ui/status.ts:27-56`).
- `renderStatusCard()` centralizes info/error/empty card roles, live regions, icons, and escaped message/detail text (`src/ui/status.ts:3-69`).
- `renderPageShell()` wraps full-page views, injects UI styles, applies `data-theme="light"`, and inserts escaped title/description plus caller-provided content (`src/ui/status.ts:71-88`).
- Shared `inputClass`, button classes, `panelClass`, and `escapeHtml()` are exported from `src/ui/status.ts:91-103`.
- Remaining repeated local patterns include panels, forms, action groups, lists/rows, and inline empty states in main (`src/entry-points/main.ts:97-176`), admin (`src/entry-points/admin.ts:103-176`), and appointment details (`src/entry-points/appointment-details.ts:84-160`).

### DaisyUI and style/build constraints
- Daisy/Tailwind CSS is imported as inline text via `src/ui/daisy.css?inline` (`src/ui/daisy.ts:1`).
- `ensureDaisyStyles()` injects one `<style>` tag with ID `ct-projects-daisy-styles`, guards non-browser contexts, and prevents duplicates (`src/ui/daisy.ts:3-12`).
- `mountDaisy()` delegates to `ensureDaisyStyles()` (`src/ui/daisy.ts:15-17`).
- `src/index.ts` eagerly imports and calls `ensureDaisyStyles()` (`src/index.ts:7-9`), so public bundle imports affect style injection.
- Tailwind/Daisy compilation enters through `src/ui/daisy.css` (`src/ui/daisy.css:1-3`), Vite Tailwind plugin wiring (`vite.config.ts:2`, `vite.config.ts:76`), and package dependencies (`package.json:25-28`).
- Custom CSS is scoped, but Daisy/Tailwind utility selectors are globally injected, so host collision checks remain necessary (`src/ui/daisy.ts:9-12`, `src/ui/status.ts:30-48`).

### Build compatibility
- `build:simple` and `build:advanced` dispatch through `scripts/build-mode.js` (`package.json:11-12`, `scripts/build-mode.js:6-20`).
- Both build modes use `src/index.ts` as a Vite library entry and emit ES output (`vite.config.ts:30-33`, `vite.config.ts:44-47`).
- Simple mode inlines dynamic imports into one bundle (`vite.config.ts:37`).
- Advanced mode allows split dynamic imports but disables module preload and manual chunking (`vite.config.ts:50-55`).
- A helper layer should avoid adding eager public imports unless they are safe for both modes; code used by any registered entry point contributes to the single simple bundle.

### Main board workflow
- Main loads `KanbanData`, selects an active project, and renders loading/error/empty/content states (`src/entry-points/main.ts:17-31`, `src/entry-points/main.ts:69-135`).
- Board helpers filter active project, board, columns, cards, and labels (`src/entry-points/main.ts:46-66`).
- Cards render draggable/focusable `article` nodes with metadata badges and six action buttons (`src/entry-points/main.ts:155-176`).
- Event binding happens after every render and attaches project selection, create-card submit, card drag/drop, and per-action button clicks (`src/entry-points/main.ts:180-230`).
- Persistence saves the whole state and rerenders (`src/entry-points/main.ts:34-38`, `src/services/kanban-storage.ts:61-79`).
- UI primitives must preserve `data-card-id`, `data-column-id`, `data-action`, draggable behavior, focus semantics, and rerender-after-save assumptions.

### Admin workflow
- Admin loads state, selects a project, renders loading/error/no-data/content states, and calls `attachEventHandlers()` after render (`src/entry-points/admin.ts:20-34`, `src/entry-points/admin.ts:65-100`).
- Admin panels cover contextual integration settings, project settings, board columns, and labels (`src/entry-points/admin.ts:103-176`).
- `persist()` normalizes board references, saves, rerenders, and emits `notification:show` (`src/entry-points/admin.ts:35-40`, `src/entry-points/admin.ts:330-337`).
- Event handlers rely on DOM IDs and data attributes such as `#project-form`, `#column-form`, `#label-form`, `data-column-id`, `data-label-id`, and `data-action` (`src/entry-points/admin.ts:179-214`).
- Destructive actions have downstream cleanup semantics: project archive changes selection/visibility, while label deletion strips label IDs from all cards (`src/entry-points/admin.ts:248-253`, `src/entry-points/admin.ts:308-312`).

### Appointment details workflow
- Appointment details is embedded and uses `renderUiStyles()` plus `.ct-projects-panel`, not the full page shell (`src/entry-points/appointment-details.ts:47-50`).
- It listens for `appointment:changed` and rerenders on host data changes (`src/entry-points/appointment-details.ts:38-43`).
- It renders compact states, appointment header, create-linked-card form, linked-card list, link-existing form, and metadata disclosure (`src/entry-points/appointment-details.ts:52-160`).
- It writes appointment links into extension-owned card state through `churchToolsContext` and persists/rerenders (`src/entry-points/appointment-details.ts:176-253`).
- Shared primitives must support compact embedded layout, disabled states, escaped external appointment data, and event-driven rerendering.

### Browser-native workflow seams
- Main card edit uses five `prompt()` calls, mutates title/description/assignee/due date/label IDs, updates `updatedAt`, and persists (`src/entry-points/main.ts:255-268`).
- Main card archive uses `confirm()`, sets `archived`, updates `updatedAt`, reorders cards, persists, and relies on `columnCards()` filtering archived cards out (`src/entry-points/main.ts:245-249`, `src/entry-points/main.ts:60-62`, `src/entry-points/main.ts:297-303`).
- Admin project creation uses `prompt()` fallback (`src/entry-points/admin.ts:219-221`).
- Admin archive project and delete label use `confirm()` (`src/entry-points/admin.ts:248-253`, `src/entry-points/admin.ts:308-312`).
- The staged replacement path selected by the developer is: shared confirm primitive first, main card edit form second, admin destructive confirmations third.

### Extension-owned schema and ChurchTools boundary
- Extension-owned domain types live in `src/domain/kanban.ts:1-73`.
- Seed data and top-level normalization live in `src/services/kanban-storage.ts:99-173`; normalization currently does not deeply migrate individual records.
- Persistent storage is one custom data value `{ key: 'kanban-state', value: KanbanData }` under custom module/category constants (`src/services/kanban-storage.ts:12-21`).
- ChurchTools-backed save JSON-stringifies the payload before custom data writes (`src/services/kanban-storage.ts:67-79`).
- ChurchTools client/base URL and `/whoami` are platform runtime boundaries (`src/lib/main.ts:37-40`, `src/lib/main.ts:117-119`).
- Custom module API shapes are ChurchTools contracts, not extension-owned schema (`src/utils/ct-types.d.ts:1575-1606`, `src/utils/kv-store.ts:216-273`).
- Custom extension data fields may be added if normalization/consumers are updated; ChurchTools schemas and endpoint contracts must not change.

## Code References
- `src/types/extension.ts:15` — host-provided `HTMLElement` mount target on `ExtensionContext`.
- `src/types/extension.ts:107-109` — public `EntryPoint<TData>` function/cleanup contract.
- `src/lib/main.ts:104-165` — render/mount lifecycle and cleanup/event-bus handling.
- `src/entry-points/index.ts:30-38` — dynamic entry-point registry names.
- `src/index.ts:7-25` — eager Daisy style setup and public exports.
- `src/ui/status.ts:27-103` — current shared UI styles, status cards, shell, class constants, and escaping.
- `src/ui/daisy.ts:1-17` — inline CSS import and singleton style injection.
- `src/entry-points/main.ts:69-176` — board render states, controls, columns, and cards.
- `src/entry-points/main.ts:180-303` — board event handlers, prompt/confirm seams, mutations, drag/drop, reorder.
- `src/entry-points/admin.ts:65-176` — admin render states and panels/forms.
- `src/entry-points/admin.ts:179-337` — admin event handlers, prompt/confirm seams, mutations, normalization.
- `src/entry-points/appointment-details.ts:47-160` — embedded appointment UI states and compact panel rendering.
- `src/entry-points/appointment-details.ts:176-253` — appointment card creation/linking and context-link persistence.
- `src/domain/kanban.ts:1-73` — extension-owned Kanban schema.
- `src/services/kanban-storage.ts:12-21` — custom data storage identity/payload shape.
- `src/services/kanban-storage.ts:61-79` — full-state save path.
- `src/services/kanban-storage.ts:99-173` — seed and normalization boundaries.
- `vite.config.ts:30-55` — simple/advanced Vite library build constraints.

## Integration Points

### Inbound References
- `src/lib/main.ts:141` — entry point is invoked with the constructed context.
- `src/lib/loaders.ts:94-95` — registry loader returns default entry point module.
- `src/entry-points/index.ts:30-38` — public entry names route to modules.
- `manifest.json:13-30` — ChurchTools extension-point metadata maps host surfaces to `main`, `admin`, and `appointmentDetails`.

### Outbound Dependencies
- `src/ui/daisy.ts:1` — UI layer depends on Vite inline CSS transform.
- `src/entry-points/main.ts:11`, `src/entry-points/admin.ts:11`, `src/entry-points/appointment-details.ts:16` — entry points depend on `KanbanStorageService`.
- `src/services/kanban-storage.ts:83-96` — storage depends on ChurchTools custom module/category creation.
- `src/utils/kv-store.ts:216-273` — storage boundary depends on ChurchTools custom data endpoints.

### Wiring Constraints
- Keep default entry point exports and registry keys stable.
- Keep public `src/index.ts` exports stable.
- Keep rendering inside `context.element`.
- Preserve or deliberately migrate all behavioral selectors used by post-render handlers.

## Precedents & Lessons
- `941deb3` introduced DaisyUI/lightweight helper adoption across all entry points. Lesson: lightweight CSS/helper injection fits the embedded model, but UI polish exposed workflow bugs requiring review fixes.
- `712940e` improved scoped UI polish and build/deploy validation. Lesson: visual helpers alone were insufficient; build modes and manual QA remained important.
- `771616d` added the multi-surface Kanban extension. Lesson: board, admin, appointment, persistence, and packaging are coupled and must be validated together.
- `233dc38` initialized the entry-point/Vite architecture. Lesson: public entry names, `src/index.ts`, dynamic registry, simple/advanced builds, and manifest wiring are load-bearing.
- Prior validation artifacts show `npm run build:simple` and `npm run build:advanced` are necessary but not sufficient; manual host rendering checks remain required.

## Open Questions
- Which specific card-edit form fields and validation rules should replace the current prompt semantics while preserving label filtering and nullable assignee/due-date behavior?
- Does the UI helper layer need extension-owned persisted UI preferences, or can all UI state remain local to entry points for the first production-ready pass?
- What manual QA matrix should define production-ready UI/UX across full-page and embedded ChurchTools contexts?

## Suggested Next Stage
Use `/skill:design .rpiv/artifacts/research/2026-05-23_17-14-44_production-ready-ui-ux-layer.md` because the change is cross-cutting across shared UI, three entry points, workflow interactions, persistence semantics, and build validation.
