# Norman without Silver Key: Other World boundary

Other World encounters for Norman without Silver Key are rejected before drawing and on restored pending decisions. The interpreter does not yet offer his Sanity substitution for optional Clue costs and lacks a checkpoint-backed non-Key reroll continuation. Blocking only when Sanity is currently sufficient would be unsafe because it may change during the encounter. The restored guard checks the encounter owner, including decisions assigned to another player. Existing Key-backed Norman encounters retain their current behavior.

This is a conservative restriction, not implementation of Norman's ability. A restored state that loses or replaces all relevant provenance cannot be authenticated by this check. Full support requires a serializable binding of the encounter, Gate, physical Clues, Sanity, decisions and once-round usage, with correct payment and reroll choices, replay protection, and multiplayer reconnection tests.

The two already-applied patches in `docs/superpowers/patches/2026-10-30-norman-world-guard-{index,room}.patch` depend on the existing dirty foundations. Do not apply them again. Verification covers the combined working tree, not this commit in isolation.
