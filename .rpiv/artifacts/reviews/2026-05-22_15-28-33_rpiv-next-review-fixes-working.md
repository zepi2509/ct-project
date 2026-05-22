---
template_version: 2
date: 2026-05-22T15:28:33+0200
author: Noah Zepner
repository: ct-project
branch: entry-points
commit: 383ac7e
review_type: working
scope: "rpiv-next review-fix working tree changes"
scope_strategy: working-tree
in_scope_files_count: 2
status: needs_changes
severity: { critical: 0, important: 4, suggestion: 3 }
verification: { verified: 7, weakened: 0, falsified: 0 }
blockers_count: 0
tags: [code-review, rpiv-next, skill-workflow]
---

# Code Review — RPIV Next Review Fixes Working Tree

**Commit:** `383ac7e` · **Status:** `needs_changes` · **Findings:** 0🔴 · 4🟡 · 3🔵 · **Verification:** 7✓ / 0− / 0✗

## Top Blockers

None.

---

## 🟡 Important

### Q1 🟡 Flags can leak into discover topic

**Where**
`.pi/skills/rpiv-next/SKILL.md:15`

**Code**
```markdown
Parse leading flags first; the remaining text is the **task subscription**.
```

**Why**
The skill defines stripped task-subscription parsing, but the completed-plan route still emits `.pi/skills/rpiv-next/SKILL.md:237` — `/skill:discover "$ARGUMENTS"`, which can include flags such as `--low-interaction --full-flow --until review` in the discover topic.

**Fix**
Change the completed-plan route to use the parsed task subscription, not raw `$ARGUMENTS`.

---

### Q2 🟡 Existing fix research/design artifacts are not mentioned in dirty-tree routing

**Where**
`.pi/skills/rpiv-next/SKILL.md:98`

**Code**
```markdown
   If the fix is already planned, route to the active fix plan's next implement/validate step instead.
```

**Why**
The general review branch and checklist allow continuing an existing fix research/design/plan chain, but the dirty-tree review-fix branch only mentions an already planned fix.

**Fix**
Broaden the dirty-tree sentence to route to the next artifact in an existing fix research/design/plan chain.

---

### Q3 🟡 Dirty passing-validation branch can reroute reviewed dirty work to code review

**Where**
`.pi/skills/rpiv-next/SKILL.md:116`

**Code**
```markdown
4. If a matching validation artifact exists and passes with no unresolved blockers, route to:
```

**Why**
This dirty-tree branch lacks a “no post-validation review exists” guard, so reviewed dirty work can be routed back to code review before the commit branch.

**Fix**
Add “and no post-validation review exists” to this dirty-tree pass route.

---

### Q4 🟡 Checklist expects more fix-chain continuation than dirty-tree text promises

**Where**
`.rpiv/test-cases/rpiv-next-routing.md:41`

**Code**
```markdown
- [ ] If a fix research/design/plan exists, it routes to the next artifact in that fix chain instead of starting duplicate research.
```

**Why**
The checklist expectation is correct, but the dirty-tree router wording only mentions an active fix plan. This duplicates Q2 from the test side.

**Fix**
Apply the Q2 wording change so router text and checklist agree.

---

## 🔵 Suggestions

### Q5 🔵 Mode output template implies mutually exclusive low-interaction/full-flow modes

**Where**
`.pi/skills/rpiv-next/SKILL.md:263`

**Code**
```markdown
Mode: <default | low-interaction | full-flow until validate|review|commit>
```

**Fix**
Change the template to allow combined mode, e.g. `default | low-interaction | low-interaction full-flow until ...`.

---

### Q6 🔵 Route checklist does not cover new low-interaction/full-flow behavior

**Where**
`.rpiv/test-cases/rpiv-next-routing.md:21`

**Code**
```markdown
## Route Matrix
```

**Fix**
Add route-matrix cases for `--low-interaction`, `--full-flow`, and `--until` boundaries.

---

### Q7 🔵 Reviewed-but-not-committed dirty-tree route lacks checklist coverage

**Where**
`.rpiv/test-cases/rpiv-next-routing.md:35`

**Code**
```markdown
- [ ] Given a matching validation artifact explicitly passes and has no unresolved blockers, and no post-validation review exists, `/skill:rpiv-next` routes to `/skill:code-review`.
```

**Fix**
Add a checklist case for passing validation with resolved review/fixes and dirty working tree routing to `/skill:commit`.

---

## Recommendation

| # | ID | Action | Alt / Note |
| - | -- | ------ | ---------- |
| 1 | Q1 | Use parsed task subscription in the completed-plan discover route. | Prevent flag leakage into discover. |
| 2 | Q2/Q4 | Align dirty-tree review-fix wording with research/design/plan fix-chain continuation. | One wording change resolves both. |
| 3 | Q3 | Add a no-review guard to dirty-tree passing-validation code-review route. | Prevent repeated code-review loop. |
| 4 | Q5-Q7 | Add low-interaction/full-flow and commit-route checklist coverage. | Suggestions, but useful for the new automation mode. |
