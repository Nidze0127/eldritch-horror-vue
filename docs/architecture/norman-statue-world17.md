# Norman, Sword, Statue and Silver Key in Lost Carcosa 17

The verified encounter tests Will and then Lore. Successful Lore closes the encountered Gate; failed Lore after successful Will loses one Sanity, while failed Lore after failed Will loses two Health. Sword applies only to Combat Encounters, absent here. The existing exact-tree and unique-source guards now admit Norman holding Sword, Statue and Key; Trish and foreign Artifacts remain guarded.

Norman can pay Sanity for a reroll or the Statue's Clue cost once per round. The reaction also supports an available Key discount or an actual physical Clue. Tests cover those payments, exhausted abilities, insufficient payment and defeat, checkpoint and inventory tampering, and private reconnect. The room test injects an internal state and does not demonstrate production persisted-game restoration.

The implementation and room test depend on pre-existing dirty foundations. Their exact already-applied deltas are `docs/superpowers/patches/2026-11-09-norman-statue-world17-{index,room}.patch`; never reapply them. Verify with `git apply --reverse --check --unidiff-zero`. Checks cover the combined working tree, not an isolated checkout.
