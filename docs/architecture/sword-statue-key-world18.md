# Sword, Statue and Silver Key in Underworld 18

The unique Silver Key owner may also hold the unique Sword of Saint Jerome and Grotesque Statue during the exact verified Underworld 18 encounter. All three are Items, any one may pay the failed Influence branch to close the bound Gate. The Statue's Sanity prevention and the Key's once-round Clue discount use the existing physical Clue ledger. Norman, Trish and foreign or additional Artifacts remain guarded. The terminal Key payment validates the remaining physical Sword and Statue before completing the Gate closure.

Engine tests cover each payment, all branches, checkpoint and inventory tampering, and a spent Key discount followed by a physical Clue payment. A real two-client reconnect test checks owner-only options, unauthorized selection and Gate closure; its injected state does not establish production persisted-snapshot restoration.

This iteration depends on pre-existing uncommitted engine and server-test foundations. Exact already-applied deltas are `docs/superpowers/patches/2026-11-10-sword-statue-key-world18-index.patch` and `docs/superpowers/patches/2026-11-10-sword-statue-key-world18-room.patch`; never reapply them. Verification covers the combined working tree, not the scoped commit in isolation.
