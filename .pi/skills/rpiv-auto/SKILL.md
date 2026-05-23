---
name: rpiv-auto
description: Autonomously drive the repository through the RPIV artifact workflow with Babysitter. Use when the user wants to continue the current RPIV flow, start the next cycle, or manage vibecoding work at a high level with minimal intervention. If active work exists, continue it until fully done; otherwise prompt for a new flow with three suggested next increments.
argument-hint: "[--until validate|review|commit|done] [--interactive|--no-interactive] [optional high-level goal]"
---

# RPIV Auto

Run the complete RPIV workflow as an autonomous, high-level product loop. Prefer Babysitter orchestration; fall back to native RPIV routing only when Babysitter is unavailable or cannot safely continue.

## Operating Intent

The developer wants to steer at a **super high level**. Keep them out of routine RPIV mechanics while preserving good outcomes:

- Keep `.rpiv/` artifacts as the source of truth.
- Continue any open RPIV flow until it is completely done.
- If no flow is open, ask for the next product increment and suggest three concrete ideas.
- Minimize intervention: auto-select safe defaults, batch checkpoints, and only stop for safety gates.
- Never bypass validation, review, or required artifacts.

## Input

`$ARGUMENTS` is optional.

Parse flags first; remaining text is the high-level goal for a new flow or an override for the active flow.

Supported flags:

- `--until validate|review|commit|done` — stop boundary. Default: `done`.
- `--interactive` — allow Babysitter/RPIV checkpoints when useful. Default.
- `--no-interactive` — choose recommended defaults unless a safety gate requires user input.

Definitions:

- **Open flow**: any active `.rpiv/` chain, dirty working tree, validation needing repair, review needing changes, uncommitted reviewed work, or upstream artifact waiting for its next RPIV stage.
- **Completely done**: active work is implemented, validated, reviewed, review findings addressed, and either committed or paused at a commit-confirmation safety gate.
- **New flow**: no open flow is active and the working tree is clean or safely committed/stashed.

## Mandatory First Step — Babysitter

On every invocation, first delegate orchestration to Babysitter when available:

```txt
/skill:babysit
```

Ask Babysitter to run an `rpiv-auto` process with this skill file as the process definition and `$ARGUMENTS` as the run input.

Babysitter instructions:

```txt
Run RPIV Auto for this repository.

Goal:
- Continue any open RPIV flow until completely done.
- If no open flow exists, prompt for a new high-level flow and offer exactly three evidence-based next-increment ideas.
- Use low-interaction defaults. Ask only for safety gates or product-direction choices.

Process constraints:
- Do not invoke /skill:rpiv-auto or /skill:rpiv-next from inside the run; execute this process definition directly to avoid recursion.
- Use the RPIV skills as the canonical stages: discover -> research -> design/explore/blueprint -> plan -> implement -> validate -> code-review -> commit.
- Preserve artifact boundaries. Never code directly from rpiv-auto routing.
- After every completed stage, re-read repo state and artifacts before choosing the next stage.
- Record active artifact, assumed approvals, blockers, and next action in the run journal.
- Stop only at: completed `--until` boundary, safety gate, failed validation/review that requires product choice, missing skill/tool, or user pause.
```

If Babysitter is unavailable, fails before producing usable orchestration instructions, or cannot safely run the process, use the native fallback below.

## Native Fallback Workflow

### 1. Discover Repository State

Use context-mode tools for large output.

Collect:

- current branch and HEAD
- `git status --short`
- recent commits when useful
- artifact inventories under:
  - `.rpiv/artifacts/discover/`
  - `.rpiv/artifacts/research/`
  - `.rpiv/artifacts/solutions/`
  - `.rpiv/artifacts/designs/`
  - `.rpiv/artifacts/plans/`
  - `.rpiv/artifacts/validation/`
  - `.rpiv/artifacts/reviews/`
  - `.rpiv/test-cases/`
- applicable `AGENTS.md` and `.rpiv/guidance/**/architecture.md`

Read the active artifact before routing.

### 2. Classify Open Flow

Choose the first matching state:

1. **Review needs changes** — latest relevant review has `needs_changes` or `requesting_changes`.
2. **Validation failed/blocked** — latest relevant validation failed, is incomplete, or has unresolved blockers.
3. **Implemented but not validated** — implementation changes exist for a plan and no matching validation exists.
4. **Validated but not reviewed** — matching validation passed and no post-validation review exists.
5. **Reviewed but not committed** — review is approved or fixes are complete, and the working tree still has relevant changes.
6. **Plan has unfinished phases** — next phase/slice is unchecked or clearly incomplete.
7. **Upstream artifact awaits next stage** — discover/research/solutions/design/plan exists and its downstream artifact does not.
8. **No open flow** — latest work is complete and the tree is clean or safely parked.

Do not start a new flow while unrelated dirty work exists unless the user explicitly chooses to park it.

### 3. Continue Open Flow Automatically

For open flow states, run or recommend the next RPIV skill and loop until done:

- Review needs changes:
  ```txt
  /skill:research "Address findings from <review-artifact>"
  ```
  If a fix research/design/plan artifact already exists, continue that fix chain instead of duplicating research.

- Validation failed/blocked:
  - implementation mismatch: `/skill:implement <plan-path> Phase N`
  - invalid plan/scope assumption: `/skill:revise <plan-path>`
  - validation rerun needed: `/skill:validate <plan-path>`

- Implemented but not validated:
  ```txt
  /skill:validate <plan-path>
  ```

- Validated but not reviewed:
  ```txt
  /skill:code-review
  ```

- Reviewed but not committed:
  ```txt
  /skill:commit
  ```
  Commit is a safety gate: ask once for approval unless the user already gave explicit commit permission.

- Plan has unfinished phases:
  ```txt
  /skill:implement <plan-path>
  ```
  In auto mode, implement all remaining phases sequentially when the plan has no unresolved blockers. Record this as an assumed approval.

- Upstream artifact awaits next stage:
  - discover -> `/skill:research <discover-artifact>`
  - research with trade-offs -> `/skill:explore <research-artifact>` then `/skill:design <solutions-artifact>`
  - research complex/cross-cutting -> `/skill:design <research-artifact>`
  - research small/strong -> `/skill:blueprint <research-artifact>`
  - solutions -> `/skill:design <solutions-artifact>`
  - design -> `/skill:plan <design-artifact>`
  - plan -> `/skill:implement <plan-artifact>`

After each stage completes, re-run state discovery and route again until the `--until` boundary or a stop condition is reached.

### 4. Start New Flow Only When Nothing Is Open

If no open flow exists:

- If `$ARGUMENTS` includes a high-level goal, start:
  ```txt
  /skill:discover "<high-level goal>"
  ```
- If no goal is provided, ask one `ask_user_question` prompt with exactly three suggested next increments plus the automatic custom-answer row.

Suggestion generation rules:

1. Derive ideas from the latest product plan, validation/review artifacts, TODO-like gaps, and current product direction in `AGENTS.md`.
2. Make ideas product-level, not implementation chores.
3. Prefer increments that improve user value and reduce known risk.
4. Use concise labels and descriptions.

Default idea pattern for this repository when evidence is available:

- **Fix review findings** — finish any needs-changes review before new feature work.
- **Polish core UX** — improve the Kanban board/admin/appointment experience using the existing baseline.
- **QA and release prep** — write/run manual QA coverage and package a releasable build.

After the user chooses, start the selected flow through `/skill:discover` unless the choice is explicitly a review-fix, in which case start `/skill:research "Address findings from <review-artifact>"`.

## Interaction Policy

Auto mode assumptions:

- Select Recommended/default options when they do not cross safety gates.
- Batch independent checkpoints.
- Continue through routine `discover -> research -> design/blueprint -> plan -> implement -> validate -> code-review` transitions.
- Treat per-slice and per-phase approvals as granted when generated artifacts/verifiers/reviewers report no blockers or violations.
- Record assumed approvals in artifacts, Babysitter journal, or final response.

Always ask before:

- changing architecture direction when multiple viable product directions exist
- changing persistence/data schema
- destructive git/file operations
- starting a new flow with unrelated dirty work present
- dismissing or applying code-review findings when product behavior changes
- committing, unless the user already explicitly approved commits for this run
- continuing after failed validation, blocker findings, missing required artifacts, or verifier/reviewer violations

## Output Format

Keep output high-level and operational:

```txt
RPIV auto status: <continuing open flow | starting new flow | stopped>
Mode: <interactive|no-interactive>, until <validate|review|commit|done>
Active artifact: <path or none>
Current stage: <discover|research|design|plan|implement|validate|review|commit|none>
Reason: <one short paragraph>
Assumed approvals: <none or concise list>
Stopped for: <none or safety gate/blocker/missing skill>

Next action:
<exact /skill command or Babysitter action>
```

When asking for a new flow, use `ask_user_question` with header `Next flow`, three options, and no separate fourth custom option because the UI adds free-text automatically.

## Compatibility

`rpiv-auto` replaces the older `rpiv-next` intent. `rpiv-next` may remain as a thin compatibility shim that delegates here, but new usage should prefer:

```txt
/skill:rpiv-auto --until done
```
