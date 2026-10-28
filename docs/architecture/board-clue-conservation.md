# Board Clue conservation at Statue preflight

The shared Artifact Clue validator requires a one-to-one mapping between unique public board markers and private physical Clue tokens. Relocation may change a marker's location independently of the token's printed location. Missing, duplicate, or orphaned board slots fail before Other World effects or dice rolls. Defeated-investigator Clue provenance is a separate remaining boundary.

The server regression depends on the existing dirty `apps/server/test/SilverKeyOtherWorld.test.ts` foundation. Its exact already-applied delta is `docs/superpowers/patches/2026-10-29-board-clue-room.patch`; do not apply it again. Verification covers the combined working tree, not this commit in isolation.
