# Yuggoth 13 test repair

The previously untracked `packages/engine/test/sword-key-yuggoth13.test.ts` had four failing assertions. While a reroll decision remains open, the authoritative dice are in `activeTest`; the encounter's dice are updated when the test finishes. The same-space guards also require the peer to be in the owner's location. The repair checks the reroll event and die, places the peer in the same space for rejection cases, and adds remote-peer positive controls.

The exact delta is stored in `docs/superpowers/patches/2026-11-07-yuggoth13-test-repair.patch`. It is already applied to the existing untracked test and must not be applied again. This commit depends on that pre-existing test and the dirty working-tree foundations; it does not contain the test's original contents. Verification covers the combined working tree.
