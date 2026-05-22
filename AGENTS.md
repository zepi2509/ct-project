# Agent Workflow

This repository uses the `@juicesharp/rpiv-pi` artifact workflow. Do not maintain a separate local `PLAN.md -> TODO.md -> Execution -> LEARNINGS.md` loop.

## Required RPIV Workflow

Use `.rpiv/` artifacts as the source of truth for discovery, research, architecture, implementation planning, validation, reviews, handoffs, and test-case documentation.

Default full-feature pipeline:

```txt
/skill:discover -> /skill:research -> /skill:design -> /skill:plan -> /skill:implement -> /skill:validate -> (/skill:code-review <-> /skill:commit)
```

Typical artifact flow:

```txt
.rpiv/artifacts/discover/  -> Feature Requirements Document
.rpiv/artifacts/research/  -> codebase research
.rpiv/artifacts/designs/   -> architecture and slice design
.rpiv/artifacts/plans/     -> phased implementation plan
implementation             -> working tree changes
.rpiv/artifacts/reviews/   -> code-review findings
.rpiv/test-cases/          -> manual QA coverage
.rpiv/guidance/            -> AI architecture guidance
```

Each RPIV skill produces an artifact intended to feed the next skill. Jump into the pipeline at a later stage only when the required input artifact already exists.

## Mandatory Cycle Behavior

When the user says "start the next cycle", "continue", "implement the next phase", or similar:

1. Treat the request as an RPIV workflow command, not as permission to code directly.
2. Identify and state the active `.rpiv/` artifact that drives the work.
3. Determine the next phase/slice from that artifact and keep the scope limited to that phase/slice.
4. Invoke the appropriate RPIV skill workflow whenever available, especially `implement` for execution and `validate` after execution.
5. If a needed skill is unavailable in the current session, pause and say so before proceeding; do not silently substitute an ad hoc workflow.
6. After implementation, run the phase success criteria and produce/update the expected RPIV validation or review artifact before claiming the cycle is complete.

Do not manually infer a phase, edit code, and only report a build result when an RPIV artifact or skill workflow is expected.

## Current Product Plan

The migrated project plan lives at:

```txt
.rpiv/artifacts/plans/kanban-project-management-extension.md
```

Use that artifact for current product direction until a more detailed RPIV `discover -> research -> design -> plan` chain supersedes it.

## When to Use Each RPIV Skill

- `discover`: capture feature intent before codebase work; produces an FRD in `.rpiv/artifacts/discover/`.
- `research`: answer codebase questions and map relevant implementation areas; consumes freeform questions or a discover artifact.
- `explore`: compare multiple implementation approaches; produces a solutions artifact.
- `design`: produce architecture decisions and vertical slices; consumes a research or solutions artifact.
- `plan`: convert a design artifact into phased implementation steps.
- `blueprint`: shortcut from research/solutions directly to an implement-ready plan when a separate design artifact is not needed.
- `implement`: execute a plan artifact phase by phase.
- `revise`: update an existing plan when constraints or review feedback change mid-stream.
- `validate`: verify that an implementation satisfies the plan's success criteria.
- `code-review`: review working tree, staged changes, commits, branches, or PRs; emits review artifacts.
- `commit`: group staged/unstaged changes into structured commits.
- `outline-test-cases`: inventory testable product areas under `.rpiv/test-cases/`.
- `write-test-cases`: generate manual QA specs for a feature.
- `annotate-guidance`: create `.rpiv/guidance/**/architecture.md` guidance for AI agents.
- `create-handoff` / `resume-handoff`: preserve or resume session state.

## Pipeline Choices

Use the full pipeline when the feature is complex, cross-cutting, or likely to need review:

```txt
discover -> research -> design -> plan -> implement -> validate
```

Use the lighter solo-work pipeline when research is strong and a separate design document is not needed:

```txt
research -> blueprint -> implement -> validate
```

Use `explore` before `design` when there are multiple viable implementation approaches and trade-offs matter.

Use `revise` instead of editing a plan ad hoc when new constraints appear after planning has started.

## Implementation Rules

Before coding:

- Identify the active RPIV artifact driving the work.
- Confirm the request is at the correct pipeline stage; if not, run the missing upstream RPIV skill first.
- If no suitable artifact exists for a non-trivial feature, create one with the appropriate RPIV skill first.
- For major features, prefer the full pipeline: `discover -> research -> design -> plan -> implement -> validate`.
- Keep implementation scoped to the current artifact phase or slice.
- Do not begin code edits for planned work until the active RPIV phase/slice is explicit.

During implementation:

- Execute the active plan phase exactly and keep phase boundaries clear.
- Keep changes focused and reviewable.
- Record deviations, blockers, and newly discovered constraints in the relevant RPIV artifact or use `revise`.
- Run relevant validation commands before claiming completion.
- If new constraints invalidate the plan, use `revise` rather than silently changing direction.
- End each implementation cycle by running `validate` or documenting why validation could not be completed.

Expected validation examples:

```bash
npm run build
npm run build:simple
npm run build:advanced
```

Use the narrowest validation that proves the change.

## Decision Rules

Ask for explicit user input before:

- Changing architecture
- Changing persistence/data schema
- Making destructive changes
- Changing deployment strategy
- Choosing between multiple product directions

When requirements are unclear, pause and ask one focused question.

## Current Project Direction

Build a minimal GitLab-like Kanban/project management extension for ChurchTools using the `entry-points` branch.

First-release scope:

- Main Kanban board
- Admin configuration
- Appointment details integration
- ChurchTools custom module KV persistence
