---
name: rpiv-next
description: Compatibility shim for the older RPIV next-step router. Prefer /skill:rpiv-auto, which uses Babysitter to continue open RPIV flows to completion or start a new high-level flow with suggested increments.
argument-hint: "[pass-through arguments for /skill:rpiv-auto]"
---

# RPIV Next — Compatibility Shim

`rpiv-next` has been superseded by `rpiv-auto`.

Use:

```txt
/skill:rpiv-auto $ARGUMENTS
```

## Delegation Rule

On invocation, do not run the legacy one-step router. Delegate to:

```txt
/skill:rpiv-auto $ARGUMENTS
```

`rpiv-auto` is the source of truth for current RPIV orchestration. It uses Babysitter when available to continue any open flow until completely done, and otherwise prompts for a new high-level flow with three suggested next increments.

## Fallback

If `/skill:rpiv-auto` is unavailable in the current session, tell the user to restart the session so Pi reloads local skills, then run:

```txt
/skill:rpiv-auto --until done
```
