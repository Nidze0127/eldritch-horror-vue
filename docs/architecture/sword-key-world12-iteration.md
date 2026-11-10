# Sword and Silver Key in Lost Carcosa 12

The scan-verified encounter tests Observation, then Lore on success to close the encountered Gate or gain Paranoia; on Observation failure the investigator chooses Delay or loses two Sanity. The Sword has only Combat effects and is inert here. The exact encounter tree and unique owner-held Sword and Key are required, with physical Clue validation; Norman, Trish, extra and foreign Artifacts remain excluded for this slice. Existing Key checkpoint and Gate lifecycle protect continuation.

Engine tests cover both free rerolls, a physical Clue payment, every branch, altered checkpoint, Gate, queue and possessions, unsupported combinations, replay and closure. The two-client test checks private choice, unauthorized rejection and reconnection using an injected JSON snapshot; it does not prove production persisted storage restoration. Independent review found no material defects.

This iteration depends on the pre-existing dirty engine and room foundations. The exact deltas in `docs/superpowers/patches/2026-11-10-sword-key-world12-{index,room}.patch` are already applied; never apply them again. Checks cover the combined working tree, not the isolated commit.
