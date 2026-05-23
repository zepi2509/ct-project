---
date: 2026-05-23T13:08:18+0200
author: Noah Zepner
commit: 10c0ba3
branch: entry-points
repository: ct-project
topic: "Preline UI adoption"
tags: [intent, frd, kanban-ui, preline, tailwind]
status: complete
last_updated: 2026-05-23T13:08:18+0200
last_updated_by: Noah Zepner
---

# FRD: Preline UI adoption

## Summary
Adopt Preline UI as the UI library for the ChurchTools Kanban/project-management extension to improve end-user polish and interaction quality. The cycle should use the full Preline JavaScript integration, bundle Preline/Tailwind assets with the extension, and cover all current surfaces: main board, appointment details panel, and admin settings.

## Problem & Intent
End-user UX.

The current extension works, but its surfaces are mostly inline-styled HTML strings. Users should experience a more polished, consistent, component-based interface across the Kanban board, appointment-task panel, and admin settings.

## Goals
- Improve visual polish and perceived product quality for end users across all extension entry points.
- Adopt Preline UI with its JavaScript components rather than only copying static styles.
- Bundle all UI assets through the extension build so deployment does not depend on external CDNs.
- Preserve existing Kanban behavior: create, edit, move, archive, link appointment cards, and configure projects/columns/labels.
- Keep the implementation compatible with ChurchTools extension entry-point rendering and Vite build modes.

## Non-Goals
- Do not change Kanban persistence, storage schema, or domain data model as part of the UI-library adoption.
- Do not replace the plain TypeScript/DOM rendering architecture with React, Vue, Svelte, or another frontend framework in this cycle.
- Do not add CDN-hosted runtime UI dependencies.
- Do not introduce new product features beyond UI-library adoption and required lifecycle wiring.

## Functional Requirements
1. The system SHALL add Preline UI and required Tailwind build support as bundled project dependencies/assets.
2. The system SHALL restyle the main Kanban board entry point using Preline-compatible component structure/classes while preserving card creation, selection, ordering, drag/drop, edit, and archive interactions.
3. The system SHALL restyle the appointment details entry point using Preline-compatible component structure/classes while preserving linked-card creation, existing-card linking, appointment metadata display, and disabled/empty states.
4. The system SHALL restyle the admin entry point using Preline-compatible component structure/classes while preserving project, column, label, and contextual-integration settings behavior.
5. The system SHALL initialize or reinitialize Preline JavaScript components after DOM replacement renders in each affected entry point.
6. The system SHALL keep styles scoped or otherwise safe for the ChurchTools host page so global Tailwind/Preline output does not unintentionally alter host UI.
7. The system SHALL keep loading, empty, and error states visually consistent with the adopted UI library.

## Non-Functional Requirements
- **Performance**: UI initialization after rerender should remain lightweight enough that existing board interactions feel immediate; research/implementation should verify bundle-size and rerender impact if Preline JS is initialized globally.
- **Security**: Existing HTML escaping and user-entered data handling must be preserved; UI-library adoption must not introduce unsanitized HTML interpolation.
- **UX / Accessibility**: Existing labels, roles, disabled states, focus visibility, and keyboard-accessible controls must remain available or improve under the Preline/Tailwind styling approach.
- **Reliability**: Preline initialization should tolerate repeated `element.innerHTML` replacement without duplicate handlers, broken widgets, or runtime exceptions.

## Constraints & Assumptions
- Current surfaces are plain TypeScript entry points that render HTML strings into a ChurchTools-provided element.
- Current shared styling is a small injected style block under `.ct-projects-shell` / `.ct-projects-panel`; most surface-specific styles are inline.
- The project currently has no Tailwind, Preline, Bootstrap, Flowbite, React, Vue, or Svelte dependency in `package.json`.
- Preline/Tailwind assets must be bundled with Vite and shipped as part of the extension, not loaded from a CDN.
- Research must verify the current Preline/Tailwind installation and build requirements before design/implementation.

## Acceptance Criteria
- [ ] Running `npm run build:simple` exits 0 after adding bundled Preline/Tailwind support.
- [ ] Running `npm run build:advanced` exits 0 after adding bundled Preline/Tailwind support.
- [ ] The main Kanban board visibly uses the adopted Preline/Tailwind component styling and still supports creating, moving, editing, and archiving cards.
- [ ] The appointment details panel visibly uses the adopted Preline/Tailwind component styling and still supports creating and linking appointment cards.
- [ ] The admin settings screen visibly uses the adopted Preline/Tailwind component styling and still supports project, column, label, and integration configuration.
- [ ] Re-rendering after save/state changes does not break Preline JavaScript component behavior or produce console errors from repeated initialization.
- [ ] Existing user-generated strings remain escaped in rendered HTML.

## Recommended Approach
Research the smallest safe Preline/Tailwind bundling path for a Vite-built ChurchTools extension, then design a shared UI asset/init seam that can be called after each plain DOM-string render. Refactor shared shell/status controls and all three entry-point surfaces to use Preline-compatible markup/classes while keeping persistence and domain logic unchanged.

## Decisions

### Problem framing
**Question**: For adopting Preline UI, what problem are you solving and who hits it?
**Recommended**: n/a — intent question
**Chosen**: End-user UX
**Rationale**: Developer selected end-user UX as the primary problem framing.

### Adoption shape
**Question**: From the probe, the board is plain TypeScript with `element.innerHTML` rerenders and inline styles (`src/entry-points/main.ts:63-109`, `src/ui/status.ts:9-31`), with no Tailwind/Preline dependency (`package.json:20-27`). What Preline adoption shape should this cycle target?
**Recommended**: Scoped CSS first — use Preline/Tailwind-inspired classes/components behind a scoped extension stylesheet; optimizes safe end-user polish, loses full Preline JS component coverage initially.
**Chosen**: Full Preline JS
**Rationale**: Developer explicitly chose the full Preline JavaScript path despite the lifecycle complexity of imperative DOM rerenders.

### Surface scope
**Question**: For the Full Preline JS adoption, which user-facing surfaces are in scope for this cycle?
**Recommended**: Main board only — restyle and initialize Preline on the Kanban board first; optimizes focused validation, loses immediate consistency in appointment/admin surfaces.
**Chosen**: All surfaces
**Rationale**: Developer chose complete UI consistency across main, appointment details, and admin entry points.

### Asset delivery
**Question**: How should Preline/Tailwind assets be delivered in the ChurchTools extension?
**Recommended**: Bundle assets — install npm packages and bundle CSS/JS with Vite; optimizes offline/reproducible extension delivery, costs build configuration changes.
**Chosen**: Bundle assets
**Rationale**: Developer accepted bundled assets to avoid CDN/runtime deployment assumptions.

### Pre-resolved codebase evidence
**Question**: Pre-resolved from codebase evidence — current UI is inline/string-rendered with shared scoped styles and no UI-library dependency.
**Recommended**: Carry this as a research/design constraint.
**Chosen**: Confirmed by probe and accepted into FRD constraints.
**Rationale**: evidence: `src/entry-points/main.ts:63-109`, `src/entry-points/appointment-details.ts:46-102`, `src/entry-points/admin.ts:62-96`, `src/ui/status.ts:9-31`, `package.json:20-27`.

## Open Questions
- None.

## Suggested Follow-ups
- Consider a later UI component extraction pass after Preline adoption, because current card/board/admin renderers are inline functions inside entry-point files (`src/entry-points/main.ts:112-150`, `src/entry-points/admin.ts:169`, `src/entry-points/appointment-details.ts:111-146`).
- Consider adding UI regression/manual QA coverage for these screens; no existing UI test files were found during the probe.

## References
- Task subscription: `Use Preline UI as ui lib`
- `src/entry-points/main.ts`
- `src/entry-points/appointment-details.ts`
- `src/entry-points/admin.ts`
- `src/ui/status.ts`
- `package.json`
