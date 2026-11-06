# Self Trish, Sword, Statue and Silver Key in Dreamlands 07

Dreamlands 07 supports the Key owner Trish with a uniquely held Sword and Statue. The scan-verified encounter tests Will −1 plus one die per held Clue, then Strength to close the encountered Gate; failure causes Health loss and Delay, or Delay and Hallucinations on the first test. The Sword and Statue do not affect these noncombat tests and Health loss. Trish's two-die Clue reroll and the Key discount interact according to the individual printed effects. Peer Trish and self Trish without Statue remain guarded for this combination.

The tests cover physical Clue payment and discounted payment, the fixed original dice pool, physical Gate closure, rejection of altered sources/checkpoints before randomness, and owner-only decisions across a real two-client reconnect. Room JSON injection exercises internal validation, not production persisted-snapshot restoration. The complete provenance-removal limitation described in `silver-key-checkpoint-evidence.md` remains.

This change depends on the pre-existing dirty engine and room-test foundations. The exact integration deltas in `docs/superpowers/patches/2026-11-07-self-trish-world07-{index,room}.patch` are already applied; do not reapply them. Verification covered the combined working tree, not this scoped commit in isolation.
