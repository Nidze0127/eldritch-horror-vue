# Norman, Statue and Silver Key in Great Hall 01

The scan-verified Great Hall 01 encounter now supports Norman with the unique Grotesque Statue and Silver Key, with or without the unique Sword of Saint Jerome. The Sword has no effect on this combat-free encounter. Existing exact-tree, physical Clue, Gate, Key checkpoint and Norman usage-ledger checks remain in force; Trish and additional Artifacts remain guarded.

Tests cover both Sanity-loss branches, Norman's once-round substitution, the Key discount and physical Clue payments, their independent exhaustion, physical rewards, Gate/card lifecycle and corrupted continuation. The two-client reconnect test checks private Statue payment and rejection of a foreign command and missing checkpoint. Its fixture substitutes investigator identity and inventory; it does not establish actual starting possessions or durable snapshot restoration. Complete removal of all checkpoint provenance signals remains indistinguishable from a non-Key snapshot as described in `silver-key-checkpoint-evidence.md`.

This iteration depends on the pre-existing dirty engine, server-test and boundary-test foundations. Exact **already-applied** deltas are `docs/superpowers/patches/2026-11-16-norman-statue-key-hall01-{index,room,boundary}.patch`; never apply them again. Checks cover the combined working tree, not a standalone checkout of the scoped commit.
