# Great Hall 16: Silver Key, Sword and Statue

The Key owner may hold both the Sword and Grotesque Statue during the exact verified Other World 16 tree. The Sword affects Combat only; this encounter has no Combat. On the failed Lore branch the Statue can prevent the printed one Sanity loss, paying a physical Clue or the Key's once-per-round discount. A failed Will can instead pay one Clue to close the encountered Gate, or decline and become Delayed. Norman and co-located Trish remain guarded for this combination.

The existing exact-tree, unique physical Artifact, Key binding and private encounter checkpoint validations remain in force. The new engine cases cover payment, refusal, Gate lifecycle, JSON restoration, reaction and corruption; the two-client room case covers rejection of a peer's intent, private reaction and reconnect. As elsewhere, complete removal of all checkpoint provenance signals remains a known limitation; production persisted-snapshot restoration is not established.

This scoped commit depends on the already-dirty working foundations. The index and room integration deltas are stored as **already-applied** `docs/superpowers/patches/2026-11-06-world16-sword-statue-{index,room}.patch`; never apply them again to this workspace. Checks cover the combined working tree, not this commit in isolation.
