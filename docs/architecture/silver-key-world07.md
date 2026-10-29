# Dreamlands 07 with Silver Key and Statue

The scanned card tests Will -1 with one additional die per held Clue. Success tests Strength to close the encountered Gate or lose two Health and become Delayed; failure becomes Delayed and gains Hallucinations. The complete parsed tree is bound on draw and continuation, retaining the existing private checkpoint, physical Clue and Artifact checks and Gate lifecycle. The Statue does not prevent Health loss.

Tests exercise all three outcomes, physical Clue reroll, private ownership, restored state and tampered Gate, checkpoint, queue and content. A two-client test verifies reconnect and Gate closure. Independent review compared the scan and implementation and found no concrete defect.

This iteration depends on pre-existing uncommitted source and room-test foundations. The exact already-applied deltas are in `docs/superpowers/patches/2026-10-29-world07-{index,room}.patch`; never reapply them. Verification covers the combined working tree, not the commit alone.
