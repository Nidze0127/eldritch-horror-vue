# Trish with a peer Gate Box in Dreamlands 07

Trish can resolve the exact Dreamlands 07 encounter with Silver Key and Sword when a living investigator at her location holds the unique Gate Box, with or without her Grotesque Statue. The Box grants a die to each test; its owner receives no Clue when Trish closes the Gate. Trish may pay a physical Clue or use the Key discount. Existing Gate Box source binding, Key checkpoint, physical supply and exact encounter-tree validation remain required.

Engine tests cover both payment modes, both printed failures, JSON continuation, Gate and card lifecycle, source changes and unauthorized decisions. The room test uses injected inventory and the internal validator; reconnect does not demonstrate persistent snapshot restoration. Complete removal of Key provenance remains the limitation described in `silver-key-checkpoint-evidence.md`.

This iteration depends on pre-existing dirty engine and room-test foundations. The exact integration deltas in `docs/superpowers/patches/2026-11-19-self-trish-peer-box-{index,room,old-test}.patch` are already applied; never reapply them. Verification covers the combined workspace, not an isolated checkout.
