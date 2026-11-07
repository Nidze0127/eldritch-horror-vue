# Self Trish, Sword and Silver Key in Dreamlands 07

The verified combat-free Dreamlands 07 tree admits the Key owner Trish with her unique Sword and no Statue. The existing self-Trish and physical Clue checks still apply. Trish's two-die reroll can use a physical Clue or the Key discount, the original held-Clue bonus remains fixed, and the Gate and encounter card follow their existing lifecycle. The zero-cost Key/Trish interaction is the existing project interpretation, not an official clarification.

The engine tests cover both payment choices, JSON continuation, corrupted Gate/Clue/source/checkpoint, duplicate Sword and Trish, altered encounter tree and Will failure. The two-client test checks owner-only decisions, foreign rejection and reconnect using internal state injection; it does not establish production persisted restoration or finish the Gate lifecycle over the socket.

This scoped commit depends on the already dirty `packages/engine/src/index.ts` and `apps/server/test/SilverKeyOtherWorld.test.ts` foundations. The exact deltas in `docs/superpowers/patches/2026-11-07-self-sword-world07-{index,room}.patch` are **already applied**; do not apply them again. Verification was performed on the combined working tree, not a standalone checkout of this commit. Complete removal of checkpoint provenance remains a known limitation.
