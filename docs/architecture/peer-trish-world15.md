# Peer Trish, Sword and Silver Key on Yuggoth 15

The scan-verified optional Clue payment leads to Lore; refusal leads to Will. Either success closes the bound Gate. This slice permits a non-Norman Sword and Key holder with one nearby Trish, without Statue or foreign Artifacts. It uses the existing exact encounter-tree, physical Clue, unique Artifact and checkpoint validation. Trish's extra reroll requires the peer's consent.

Engine tests cover discounted payment and approved or declined consent, ordinary payment and refusal, Gate closure, card discard, physical Clue and rejected corrupted continuations. A two-client test reconnects the Trish player during consent and checks ownership and corrupted checkpoint rejection. The test injects internal state and does not establish production persisted-snapshot restoration.

This depends on the pre-existing dirty implementation in index.ts and SilverKeyOtherWorld.test.ts. The exact deltas are stored as already-applied patches in docs/superpowers/patches/2026-11-09-peer-trish-world15-{index,room}.patch. Never reapply them. Verification covers the combined working tree.
