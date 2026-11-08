# Norman, Sword and Silver Key in City 09

The exact scan-verified City 09 tree admits Norman carrying the unique Sword and Silver Key. His Sanity substitution for the failed Will branch is separate from the Key discount and once-round Sanity reroll. The existing exclusions for Trish, other colocated Artifacts, and invalid physical sources remain. Engine tests cover physical Clue and Sanity payment, discount, reroll, Gate lifecycle and corrupted continuation. Used Key and last Sanity are covered by shared-mechanic tests, not repeated for this combination.

The real two-client reconnect test uses internally injected state; it does not establish production persisted-snapshot restoration. Complete removal of checkpoint provenance remains the existing documented limitation.

This change depends on the existing dirty engine and room foundations. The exact already-applied deltas are in `docs/superpowers/patches/2026-11-08-norman-world09-index.patch` and `docs/superpowers/patches/2026-11-08-norman-world09-room.patch`; do not reapply them. Verification covers the combined working tree, not this commit in isolation.
