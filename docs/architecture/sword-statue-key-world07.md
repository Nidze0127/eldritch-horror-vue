# Sword, Statue and Silver Key in Dreamlands 07

Dreamlands 07's scan shows a Will test with one additional die per held Clue, followed on success by Strength. Its outcomes close the encountered Gate, cause Health loss and Delay, or cause Delay and Hallucinations. It is not a Combat Encounter and has no Sanity loss, so neither Sword nor Statue changes these outcomes. The existing exact-tree guard now permits the Key owner to hold one physically unique Sword and Statue together. Norman, Trish and foreign colocated Artifacts remain guarded.

Engine tests cover the printed outcomes, physical Clue payment and held-Clue bonus, free reroll renewal, duplicate sources, and altered Gate, checkpoint, queue and content. A real two-client room test checks owner reconnect, peer rejection, private decision and Gate closure. Its internal JSON state injection does not establish production persisted restoration.

This change depends on pre-existing dirty engine and server test foundations. The exact integration deltas in `docs/superpowers/patches/2026-11-07-sword-statue-world07-{index,room}.patch` are already applied and must never be reapplied. Verification covers the combined working tree, not this commit alone.
