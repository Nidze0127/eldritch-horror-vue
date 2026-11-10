# Self Trish, Sword and Silver Key in The Abyss 23

The Key owner Trish may resolve the exact existing Abyss 23 instruction tree while holding the Sword, provided the existing physical Clue validation succeeds and no other Trish is present. The Sword has no combat effect in this encounter. The owner Statue combination, peer Trish and foreign Artifacts remain guarded. The Key checkpoint continues to bind the encounter, sources, Gate, queue, physical Clues and reroll state.

Tests cover physical and discounted two-die rerolls, per-test free Key rerolls, successful Gate closure, failed branches, source and checkpoint corruption, and owner-only reconnect. The room test injects internal state and does not demonstrate production persisted restoration. Independent review checked the card scans and guard; its two coverage requests were addressed.

This iteration depends on the existing uncommitted engine and room foundations. The exact deltas in `docs/superpowers/patches/2026-11-10-self-trish-world23-{index,room}.patch` are already applied to the working tree; do not apply them again. Verification covers the combined working tree rather than this commit in isolation.
