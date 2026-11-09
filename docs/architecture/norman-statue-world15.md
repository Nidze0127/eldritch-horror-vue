# Norman, Sword, Statue and Silver Key on Yuggoth 15

The exact verified Yuggoth 15 encounter now admits Norman holding the Sword, Statue and Silver Key. The printed optional Clue cost leads to Lore, and refusal leads to Will; success closes the bound Gate, while failures give Hallucinations or lose Health respectively. Neither branch invokes the Statue. Existing exact-tree, unique physical Artifact, Clue, Key and checkpoint validation remain in force; Trish and foreign Artifact boundaries remain closed.

Tests cover the discounted payment followed by Norman's Sanity reroll, Norman's alternative payment and refusal, physical Clue preservation, invalid checkpoint and source rejection, replay, Gate and card lifecycle. A two-client test reconnects at the private payment and rejects a corrupt checkpoint; it injects internal state and does not establish production persisted-snapshot restoration.

This change depends on the pre-existing dirty implementation in index.ts and SilverKeyOtherWorld.test.ts. The exact deltas are stored as already-applied patches in docs/superpowers/patches/2026-11-09-norman-statue-world15-{index,room}.patch. Never reapply them. Verification covers the combined working tree.
