# Lost Carcosa 17: Silver Key and Sword

The scan-verified Lost Carcosa 17 has no Combat: Will success leads to Lore (close the Gate or lose one Sanity); failure leads to Lore -1 (close the Gate or lose two Health). The Sword has no applicable effect. The existing exact-tree, unique-source and checkpoint checks admit the Key and Sword owner only with no active Trish, Norman, Statue or other colocated Artifacts. Those combinations remain guarded pending independent coverage. Other World payment and Gate/card lifecycles are unchanged.

The original test failed with ENCOUNTER_UNSUPPORTED. Fourteen engine cases cover both branches, paid and free rerolls, physical Clue discard, corrupted source/checkpoint and excluded combinations. The two-client room case exercises privacy, unauthorized choice, reconnect and Gate closure; it injects internal state and does not establish production persisted restoration. An independent reviewer verified the scans and reviewed the implementation and tests.

The index and room files were already dirty. The two accompanying patches are exact **already-applied** deltas against the snapshots in .superpowers; do not apply them again. They depend on the existing uncommitted foundation; checks cover the combined workspace, not this commit alone. The known complete-provenance-removal limitation remains.
