# ChurchTools Kanban / Project Management Extension Plan

## Goal

Build a minimal GitLab-like Kanban board and project management extension for ChurchTools using the `entry-points` architecture.

The extension should support a full multi-entry integration:

- Main entry point: primary project board UI
- Admin entry point: configuration and templates
- Contextual ChurchTools entry points: start with appointment details integration

## Product Vision

A lightweight project/task board for church teams that lives inside ChurchTools and can connect work items to ChurchTools contexts such as appointments/events.

The first usable version should feel like a minimal GitLab issue board:

- Projects contain boards
- Boards contain columns/statuses
- Columns contain cards/tasks
- Cards can be moved through workflow states
- Cards can be assigned, labeled, described, and linked to ChurchTools context

## Architecture Direction

Use the `entry-points` branch as the foundation.

Key existing areas:

- `src/entry-points/main.ts` — primary extension UI
- `src/entry-points/admin.ts` — admin/config UI
- `src/entry-points/appointment-details.ts` — ChurchTools contextual integration
- `src/lib/` — runtime, loaders, event bus
- `src/utils/kv-store.ts` — ChurchTools custom module key-value persistence
- `manifest.json` — extension entry-point metadata

Persistence should use ChurchTools custom module storage through the existing KV utilities unless a better ChurchTools-native storage mechanism becomes necessary later.

## Core Data Model

Initial entities:

### Project

- `id`
- `name`
- `description`
- `createdAt`
- `updatedAt`
- `archived`

### Board

- `id`
- `projectId`
- `name`
- `columnIds`
- `createdAt`
- `updatedAt`

### Column

- `id`
- `boardId`
- `name`
- `order`
- `color`
- `isDoneColumn`

Default columns:

- Backlog
- Todo
- Doing
- Review
- Done

### Card / Task

- `id`
- `projectId`
- `boardId`
- `columnId`
- `title`
- `description`
- `assigneePersonId`
- `dueDate`
- `labelIds`
- `churchToolsContext`
- `order`
- `createdAt`
- `updatedAt`
- `completedAt`

### Label

- `id`
- `projectId`
- `name`
- `color`

### ChurchTools Context Link

Used to connect cards to ChurchTools surfaces.

- `type`, e.g. `appointment`
- `id`
- `title`
- optional metadata needed by the entry point

## Phase 1 — Foundation

- Rebrand package/manifest/docs away from boilerplate language.
- Define TypeScript domain types for projects, boards, columns, cards, labels, and ChurchTools context links.
- Create a storage service on top of `kv-store.ts`.
- Add seed/default data creation for first run.
- Establish simple loading/error UI helpers shared across entry points.

## Phase 2 — Main Entry Point

Build the primary board experience.

Features:

- Project selector
- Board view with columns
- Create card
- Edit card title/description/assignee/due date/labels
- Delete/archive card
- Move card between columns
- Persist card ordering/status
- Empty states and basic error handling

Initial implementation can use simple HTML/CSS and native drag/drop or button-based movement before adding richer interactions.

## Phase 3 — Admin Entry Point

Build configuration and project administration.

Features:

- Manage projects
- Manage default columns
- Manage labels
- Configure whether contextual integrations are enabled
- Optional project templates

## Phase 4 — ChurchTools Contextual Integration

Start with appointment details.

Features:

- Show cards linked to the current appointment
- Create a card from the appointment details context
- Link an existing card to the appointment
- Display basic appointment metadata on linked cards

Future contextual integrations can follow the same pattern after appointment details works.

## Phase 5 — Polish and Validation

- Improve visual design
- Add keyboard/accessibility basics
- Add confirmation flows for destructive actions
- Validate production build modes
- Update docs
- Test packaging/deployment flow

## Initial Success Criteria

The first release is successful when:

- The extension builds on the `entry-points` branch.
- The main entry point shows a usable Kanban board.
- Cards can be created, edited, moved, and persisted.
- Admin entry point can configure at least projects/columns/labels.
- Appointment details entry point can show/create cards linked to an appointment.
- Data survives reloads through ChurchTools custom module storage.

## Open Questions

Track unresolved product and architecture questions in follow-up RPIV artifacts or implementation plan phases.

Examples:

- Which ChurchTools permissions should gate admin features?
- Should cards be globally visible or scoped by ChurchTools person/team/group?
- Should comments/activity be in the first release or deferred?
- Should card movement use drag/drop immediately or start with move buttons?
