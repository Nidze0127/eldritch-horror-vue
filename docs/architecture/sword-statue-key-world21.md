# Dreamlands 21: Sword, Statue and Silver Key

The scan-verified Dreamlands 21 encounter supports a non-Norman investigator holding a unique Sword, Grotesque Statue and Silver Key. The exact encounter tree and physical sources remain validated. Its effects do not cause Sanity loss; the Statue can be discarded as an Item. After a terminal Key discard the continuation revalidates the remaining Sword and Statue and must finish atomically. Other investigators' Artifacts and colocated Trish remain guarded.

Engine coverage includes all three discard choices, supply conservation, corrupted checkpoint, Gate, queue, content and supply, and both Lore-success choices. A two-client reconnect test checks ownership, hidden state and corrupt checkpoint; it injects internal state and does not establish production persisted-snapshot restoration. Observation success and a Key reroll with all three held remain coverage opportunities.

This slice depends on pre-existing uncommitted foundations. The exact integration deltas in `docs/superpowers/patches/2026-11-09-world21-sword-statue-index.patch` and `docs/superpowers/patches/2026-11-09-world21-sword-statue-room.patch` are already applied; do not apply them again. Checks cover the combined working tree.
