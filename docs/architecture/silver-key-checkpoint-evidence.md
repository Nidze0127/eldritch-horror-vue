# Silver Key encounter checkpoint evidence

A pending encounter whose restored decision still offers a Silver Key reroll or payment, or whose active test records use of its free reroll, requires the Silver Key checkpoint even if the holder, usage and checkpoint marker were removed. This rejects such inconsistent snapshots before resolving a decision or restoring a room. The existing checkpoint continues to bind the complete pending state and content.

This is a bounded integrity improvement, not proof against arbitrary deletion of every provenance signal. In particular, Other World card 14 with an exhausted discount can offer only Norman's Sanity payment and decline. If the Key, usage, seal and marker are all stripped, the remaining state can be indistinguishable from a legitimate non-Key encounter. Independent review reproduced that case. A broader solution needs a mandatory encounter provenance scheme and an explicit legacy-save migration or fail-closed boundary; do not infer provenance from ordinary option IDs or claim this case is protected.

The room test depends on the existing dirty room-test foundation. Its exact already-applied delta is recorded in `docs/superpowers/patches/2026-10-28-key-checkpoint-evidence-room.patch`; do not apply it again. Verification covers the combined working tree, not a clean checkout of this scoped commit.
