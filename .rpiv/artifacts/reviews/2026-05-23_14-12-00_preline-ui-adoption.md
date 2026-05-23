---
date: 2026-05-23T14:12:00+0200
author: Noah Zepner
commit: 10c0ba3
branch: entry-points
repository: ct-project
topic: "Preline UI adoption"
tags: [code-review, kanban-ui, preline, tailwind, vite]
status: passed
plan: .rpiv/artifacts/plans/2026-05-23_14-05-00_preline-ui-adoption.md
validation: .rpiv/artifacts/validation/2026-05-23_14-10-00_preline-ui-adoption.md
---

# Code Review: Preline UI adoption

## Review Scope
Reviewed pending implementation changes for Preline/Tailwind adoption across build configuration, shared UI primitives, runtime Preline initialization, and the main, appointment, and admin entry points.

## Summary
No blocking findings.

## Checks
- Public exports in `src/index.ts` remain present after adding style injection.
- `vite.config.ts` still uses `src/index.ts` as the library entry for both simple and advanced build modes and still copies `manifest.json` for production builds.
- `src/ui/preline.ts` uses idempotent style injection and repeat-safe cleanup/init for the intended plugin set.
- `src/ui/status.ts` keeps scoped shell/panel rules and escaping.
- Main board selectors and card persistence/drag/action flows are preserved.
- Appointment panel selectors, contextual metadata construction, card creation/linking, and storage save flow are preserved.
- Admin selectors, storage normalization, notification emission, and project/column/label workflows are preserved.
- `npm run build:simple` and `npm run build:advanced` passed after fixing the Preline CSS variant import path.

## Non-blocking Notes
- `npm install` reported existing dependency audit issues: 2 moderate and 4 high. No `npm audit fix` was run because it could make unrelated dependency changes outside the Preline/Tailwind adoption scope.
- Working tree includes a pre-existing modification to `.pi/skills/rpiv-next/SKILL.md`; it was not reviewed as part of this implementation scope.

## Result
Approved for this RPIV flow. No code changes required from review.
