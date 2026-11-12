# Sword and Silver Key in City of the Great Race 19

The Key holder may resolve the scan-verified, combat-free card with a unique Sword and optionally a unique Grotesque Statue. The exact printed tree and physical Clue inventory are validated; Norman, Trish and other colocated Artifact combinations remain guarded. The successful Influence branch gains two physical Clues before the Lore test, and the original Gate closes only on Lore success. The failure branch retains its Delay or Paranoia and Sanity choice, including the existing Statue reaction.

The tests cover physical and discounted Clue rerolls, both branches, Gate and card lifecycle, checkpoint and source corruption, and a private two-client reconnect. The room test injects a JSON snapshot through an internal boundary; it does not establish production persistent-save restoration. Complete removal of all Key provenance remains the limitation described in `silver-key-checkpoint-evidence.md`.

This iteration depends on pre-existing uncommitted engine and room-test foundations. Its exact changes to those already-dirty files are stored as **already-applied** patches in `docs/superpowers/patches/2026-11-12-sword-world19-{index,room}.patch`; never apply them again. Verification covers the combined working tree, not a clean checkout of this scoped commit alone.
