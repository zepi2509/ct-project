---
date: 2026-05-23T14:10:00+0200
author: Noah Zepner
commit: 10c0ba3
branch: entry-points
repository: ct-project
topic: "Preline UI adoption"
tags: [validation, kanban-ui, preline, tailwind, vite]
status: passed
plan: .rpiv/artifacts/plans/2026-05-23_14-05-00_preline-ui-adoption.md
---

# Validation: Preline UI adoption

## Scope
Validated implementation of `.rpiv/artifacts/plans/2026-05-23_14-05-00_preline-ui-adoption.md` against the active design `.rpiv/artifacts/designs/2026-05-23_13-27-53_preline-ui-adoption.md`.

## Commands Run
| Command | Result | Notes |
| --- | --- | --- |
| `npm install` | Passed | Added/updated Preline and Tailwind dependencies in `package-lock.json`; npm reported 6 audit vulnerabilities unrelated to this validation flow. |
| `npm run build:simple` | Failed once, then passed | First failure: `preline/variants.css` is not exported by the package. Fixed CSS import to `../../node_modules/preline/variants.css`. Final run completed TypeScript and Vite build, copied `manifest.json`. |
| `npm run build:advanced` | Passed | Completed TypeScript and Vite build with split chunks, copied `manifest.json`. |

## Phase Results
### Phase 1: Build assets and Preline init foundation
Status: Passed
- `package.json` and `package-lock.json` include `preline`, `tailwindcss`, `@tailwindcss/vite`, and `@tailwindcss/forms`.
- `vite.config.ts` includes Tailwind Vite plugin and preserves production manifest copy.
- `src/index.ts` preserves public exports and calls `ensurePrelineStyles()`.
- `src/ui/preline.ts` uses `preline/non-auto` with dropdown/select/tabs/overlay.
- Deviation: CSS imports `../../node_modules/preline/variants.css` because Preline 4.2.0 does not export `preline/variants.css` through package exports.

### Phase 2: Shared shell and status primitives
Status: Passed
- `src/ui/status.ts` exports `escapeHtml` plus shared class constants.
- `.ct-projects-shell`, `.ct-projects-panel`, and `.ct-projects-responsive-grid` scoped rules remain present.
- `renderStatusCard()` escapes message and detail.

### Phase 3: Main board Preline restyle
Status: Passed
- `mountPreline(element)` is called through `setHtml()` after DOM replacement.
- Selectors and handlers for project selection, card creation, card actions, card rows, and column drop zones remain present.
- Build validation confirms type compatibility.

### Phase 4: Appointment panel Preline restyle
Status: Passed
- `mountPreline(element)` is called through `setPanelHtml()` after DOM replacement.
- Selectors for linked card creation and existing-card linking remain present.
- Storage save/rerender flow and escaped interpolation boundaries are preserved.

### Phase 5: Admin settings Preline restyle and final checks
Status: Passed
- `mountPreline(element)` is called through `setHtml()` after DOM replacement.
- Admin selectors for context toggle, project form, project actions, column rows/actions, label rows/actions remain present.
- Simple and advanced builds passed.

## Final Status
Passed. Implementation satisfies the plan success criteria with one documented Preline CSS import adjustment required by package exports.
