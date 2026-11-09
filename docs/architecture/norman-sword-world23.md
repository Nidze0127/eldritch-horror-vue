# Norman with Sword and Silver Key in The Abyss 23

The scan-verified encounter is combat-free, so Sword does not change its tests. Norman can use his Sanity substitution with Silver Key, with or without his own unique Grotesque Statue. When the failed Will test causes simultaneous Health and Sanity loss, Statue can prevent only Sanity; its cost can be paid with a physical Clue, Key's available discount, or Norman's available substitution. Existing exact-tree, physical source, Gate and private checkpoint validation remains in force; Trish and foreign Artifacts remain guarded.

Engine tests cover payment, once-per-round and last-Sanity limits, physical Clue conservation, Gate closure, and corrupted checkpoints and sources. A two-client test checks private reroll and reconnection, using internal state injection; it does not establish restoration from persistent storage. An independent review verified the scans and found no blocking issue.

This iteration depends on existing uncommitted engine and room-test foundations. The exact already-applied deltas are `docs/superpowers/patches/2026-11-10-norman-world23-index.patch` and `docs/superpowers/patches/2026-11-10-norman-world23-room.patch`; do not reapply them. Verification covers the combined working tree, not this commit alone.
