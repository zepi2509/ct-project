---
date: 2026-05-23T17:07:44+0200
author: Noah Zepner
commit: 941deb3
branch: entry-points
repository: ct-project
topic: "Production-ready UI/UX"
tags: [intent, frd, ui, ux, entry-points, daisyui]
status: complete
last_updated: 2026-05-23T17:07:44+0200
last_updated_by: Noah Zepner
---

# FRD: Production-ready UI/UX

## Summary
Build a production-ready UI/UX layer for the ChurchTools Kanban extension now that the baseline board, admin, and appointment flows are tested. The increment should make all user-facing surfaces feel cohesive, clear, and polished while allowing workflow improvements and a lightweight component-helper layer that fits the existing ChurchTools entry-point contract.

## Problem & Intent
The developer wants to “create a good ui/ux now that the basics are tested” for **all users**. Success means the main board, admin configuration, and appointment details integration feel like one production-ready product rather than three separately assembled template-string screens.

## Goals
- Establish a reusable UI component/helper layer for production-quality layout, panels, forms, actions, lists, empty states, and feedback states.
- Improve cohesion and clarity across the main board, admin settings, and appointment details surfaces.
- Permit UX workflow improvements where they make the product feel production-ready, including replacing browser-native prompt/confirm seams where appropriate.
- Keep the ChurchTools extension entry-point model working for full-page and embedded panel contexts.
- Follow UI/UX best practices for hierarchy, responsive behavior, accessibility, clear actions, and predictable state feedback.

## Non-Goals
- Do not introduce a full component framework/runtime unless later research disproves the lightweight helper approach.
- Do not change ChurchTools-owned schemas or ChurchTools platform contracts.
- Do not treat the work as purely visual restyling; interaction quality and production readiness are in scope.
- Do not bypass the existing RPIV validation/review workflow for this larger UI change.

## Functional Requirements
1. The system SHALL provide a shared UI helper/component layer that can render common product primitives without requiring a new runtime framework.
2. The system SHALL apply the shared UI layer across the main board, admin configuration, and appointment details entry points.
3. The system SHALL improve production-readiness of primary workflows, including action clarity, empty/setup states, form ergonomics, and feedback after changes.
4. The system SHALL allow custom Kanban extension schema changes when needed for UI/UX quality, while avoiding changes to ChurchTools-owned schemas or platform contracts.
5. The system SHALL preserve the default `EntryPoint` function contract and mounting into `context.element` for all registered entry points.
6. The system SHALL preserve both full-page layouts (`main`, `admin`) and embedded appointment panel layouts.
7. The system SHALL provide accessible focus, keyboard, labeling, and responsive behavior for new or revised UI primitives.

## Non-Functional Requirements
- **Performance**: UI helpers should remain lightweight and compatible with the current Vite library build and simple single-file mode; avoid avoidable runtime dependencies.
- **Security**: Rendering must preserve or improve current escaping/XSS protections for user and model values.
- **UX / Accessibility**: Follow production UI/UX best practices: clear hierarchy, consistent component language, visible feedback, keyboard-accessible controls, useful empty states, and responsive behavior in ChurchTools containers.
- **Reliability**: Revised workflows must keep persistence and event binding predictable after rerenders, with validation covering build and critical visible states.

## Constraints & Assumptions
- The current app is a Vite-built ChurchTools extension with `src/index.ts` as the public library entry and registered entry modules for `admin`, `main`, and `appointmentDetails`.
- Existing UI is direct HTML-string rendering with manual event binding and shared helpers in `src/ui/status.ts`.
- DaisyUI/Tailwind are already present and can remain part of the visual foundation unless downstream research finds a better production path.
- A lightweight component/helper layer is preferred over adding React/Preact/Lit/Web Components because it optimizes bundle stability and compatibility with the current entry-point model.
- Custom extension data schema can change if required for production-ready UI/UX, but ChurchTools-owned schema/contracts must not change.

## Acceptance Criteria
- [ ] Running `npm run build:simple` exits 0 after the UI/UX changes.
- [ ] Running `npm run build:advanced` exits 0 after the UI/UX changes.
- [ ] Main board, admin configuration, and appointment details all visibly use the shared UI helper/component layer.
- [ ] At least one browser-native `prompt()` or `confirm()` workflow is replaced or redesigned when research confirms it is a high-impact production-readiness seam.
- [ ] Revised screens include clear empty/loading/error/success feedback that a reviewer can verify in the local dev harness or ChurchTools host preview.
- [ ] New or revised controls have keyboard/focus behavior and accessible labels/roles appropriate to their function.
- [ ] Any custom extension schema change is documented in the downstream plan and does not require changing ChurchTools-owned schemas.

## Recommended Approach
Research a lightweight UI helper/component layer that sits under `src/ui/` and preserves the existing `EntryPoint` mount contract. Use it to systematically improve shared primitives and then apply them to `main`, `admin`, and `appointmentDetails`, allowing targeted workflow changes where they materially improve production readiness.

## Decisions

### User scope
**Question**: For “create a good UI/UX now that the basics are tested,” what problem are you solving and who hits it most today?
**Recommended**: n/a — intent question
**Chosen**: All users
**Rationale**: The feature should improve the first-release experience across board, admin, and appointment users, not only one role.

### Architecture direction
**Question**: From the probe I inferred that this UX pass should keep the current DaisyUI + template-string entry-point architecture and polish all three surfaces, rather than introduce a component framework or focus only one surface. Keep that direction?
**Recommended**: Keep the existing DaisyUI/shared-helper architecture and all-three-surfaces scope from `src/ui/status.ts` and `src/entry-points/*`.
**Chosen**: New UI layer
**Rationale**: The developer wants production-ready UI/UX and accepted an architecture-level UI layer change; evidence: current direct entry-point rendering and helper seams are concentrated in `src/entry-points/main.ts`, `src/entry-points/admin.ts`, `src/entry-points/appointment-details.ts`, and `src/ui/status.ts`.

### UI layer shape
**Question**: For the new UI layer, which tradeoff should the FRD optimize for?
**Recommended**: Component helpers — optimizes bundle stability and current EntryPoint compatibility; loses framework-level state/lifecycle ergonomics.
**Chosen**: Component helpers
**Rationale**: This fits the current Vite library build, single public entry, and `context.element` mounting model while still creating a reusable UI layer.

### Primary UX goal
**Question**: What should this UI/UX increment primarily improve for all users?
**Recommended**: Cohesion clarity
**Chosen**: Cohesion clarity
**Rationale**: The desired value is a coherent production product experience across all surfaces.

### Visible scope
**Question**: Which visible outcomes should be in scope for this FRD?
**Recommended**: n/a — multi-select detail question
**Chosen**: Shared primitives, Board polish, Admin polish, Appointment polish
**Rationale**: All major user-facing surfaces should adopt the new UI helper layer.

### Workflow flexibility
**Question**: What should this UI/UX pass explicitly not do?
**Recommended**: No data changes
**Chosen**: Allow workflow changes
**Rationale**: Production-ready UX may require changing interactions, not only presentation.

### Data/schema boundary
**Question**: If workflow changes are allowed, should data/persistence schema changes still be off-limits for this increment?
**Recommended**: No schema changes
**Chosen**: Custom schema yes but not the ChurchTools schema
**Rationale**: Extension-owned data can evolve for UI/UX quality, but ChurchTools platform contracts remain a boundary.

### Production-readiness anchor
**Question**: Which workflow improvement should be the anchor acceptance criterion for “good UX”?
**Recommended**: In-page actions
**Chosen**: Follow best practices to build a production-ready UI/UX
**Rationale**: The acceptance target should be broader than one interaction seam and should include hierarchy, accessibility, responsive behavior, feedback, and polished workflows.

## Open Questions
- Which specific workflow changes should be prioritized first after codebase research: in-page card editing, admin row editing, onboarding/empty states, or appointment linking?
- Are custom extension schema changes actually necessary for production-ready UI/UX, or can the desired polish be achieved with existing data shapes?
- What manual QA scenarios should define “production-ready” for the three ChurchTools entry-point contexts?

## Suggested Follow-ups
- Consider replacing browser-native prompts/confirms discovered in current UI flows: `src/entry-points/main.ts` and `src/entry-points/admin.ts` contain the current prompt/confirm seams.
- Consider whether global DaisyUI/Tailwind injection needs stronger host collision protection before release; current injection is centralized in `src/ui/daisy.ts`.

## References
- User request: “create a good ui/ux now that the basics are tested”
- `.rpiv/artifacts/plans/kanban-project-management-extension.md`
- `.rpiv/artifacts/plans/2026-05-23_14-05-00_preline-ui-adoption.md`
- `.rpiv/artifacts/validation/2026-05-23_15-26-28_daisyui-ui-polish.md`
- `src/entry-points/main.ts`
- `src/entry-points/admin.ts`
- `src/entry-points/appointment-details.ts`
- `src/ui/status.ts`
- `src/ui/daisy.ts`
- `vite.config.ts`
