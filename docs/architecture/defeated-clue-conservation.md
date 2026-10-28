# Defeated Clue conservation

Artifact Clue preflight checks that each nonempty defeated Clue pool belongs to a unique defeated-investigator sheet, and that each sheet's nonnegative count matches its physical pool. A missing pool is compatible with a zero count, as are empty stale pools. Existing defeat transfers held tokens to the investigator's defeated pool; No Peace later discards those tokens. Invalid state is rejected before Other World effects or dice.

The room regression depends on the existing dirty `apps/server/test/SilverKeyOtherWorld.test.ts` foundation. Its exact already-applied delta is `docs/superpowers/patches/2026-10-29-defeated-clue-room.patch`; do not apply it again. Verification covers the combined working tree, not this commit in isolation.
