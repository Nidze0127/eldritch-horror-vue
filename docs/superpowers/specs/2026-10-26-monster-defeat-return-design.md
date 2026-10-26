# Physical Monster return after defeat

Self-reviewed and self-approved 26 October 2026 under the automation's explicit authority.

## Intent and evidence

While inspecting the actual Flute of the Outer Gods front, the live board-combat and T'tka defeat handlers were found to append normal tokens without randomizing the cup. Reference Guide printed page8 requires randomization after defeat as well as discard; page5 keeps setup-set-aside tokens out of the cup. Preserve the already implemented set-aside return and fix the missing randomization before building additional Monster defeat abilities.

## Approaches

Duplicating the fix preserves two drifting disposition implementations. A general defeat/reaction framework would require Wraith source evidence and unnecessary continuation design. Choose one small internal physical-return helper used by both existing callers, leaving their event, damage, reaction and action orchestration in place.

## Contract

Normal defeat returns one token to the existing cup and randomizes its full contents through injected context. A setup-set-aside normal token returns to set_aside:<monsterId> without touching the cup or requiring a shuffle. Epic defeat never enters the normal cup. Zero/one-element cups need no random permutation input. Missing required RNG or a thrown/non-permutation shuffle fails the containing command atomically, preserving the prior decision, Monster, cost and action. Existing caller validation remains authoritative; no new Monster text is admitted.

Cover partial damage/no defeat, repeated restored decisions, owner denial, simultaneous investigator defeat, physical destinations, deterministic shuffled order and invalid shuffle rollback. Exercise real two-peer production-room flow and existing serial browser configs. Preserve the !defeated && !eliminated toughness predicate.

## Boundaries

No Flute admission, Wraith reaction, special combat, Mystery collection, random Artifact reward, new protocol/UI or dependency. Reference Guide p6 makes Epic Monsters immune to Flute's direct defeat; converting it into toughness damage is incorrect. Flute implementation still requires verified applicable Monster backs and complete reactions. Existing Agency source audit is not repeated.

Historical dirty engine/server foundations remain outside the commit. Capture only exact already-applied own changes as reversible patches, never reapply them. No worktree/push/merge/publish/schedule changes.
