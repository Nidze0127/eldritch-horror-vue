# Trish, Sword, Statue and Silver Key in Dreamlands 21

The Key owner Trish may resolve the scan-verified Dreamlands 21 with the unique Sword and Grotesque Statue. The encounter causes no Sanity loss, so the Statue's prevention ability does not trigger; its physical identity remains validated. The exact card tree, Clue ledger, Key checkpoint, Gate binding and terminal Item-discard validation remain in force. Peer Trish and unsupported possessions remain excluded.

Engine tests cover two-die discounted and paid rerolls, both success choices, three Item discards, physical conservation, and corrupted sources, checkpoint, Gate, queue and card tree. The two-client reconnect test checks owner-only choice and privacy with injected room state; it does not establish production persisted-snapshot restoration.

This change depends on the existing dirty engine and room-test foundations. The exact deltas in `docs/superpowers/patches/2026-11-09-trish-statue-sword-world21-{index,room}.patch` are already applied; never apply them again. Verification covers the combined working tree, not an isolated checkout.
