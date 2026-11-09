# Norman, Sword and Silver Key on Yuggoth 15

The existing exact Yuggoth 15 instruction tree now admits Norman holding the unique Sword and Silver Key. The printed optional Clue payment leads to Lore; declining leads to Will. Success closes the encountered Gate; failures give Hallucinations or cost one Health, respectively. Sword adds no combat effect here. Trish, Statue and foreign Artifact combinations remain guarded.

The Key discount and Norman's Sanity substitution use the existing private payment and test checkpoint. Engine tests cover both payment modes, Norman's reroll, physical Clue preservation, decline, failure, stale commands and source/checkpoint tampering. A real two-client room test covers owner-only payment, rejection of a foreign command and corrupted internal restoration, and reconnect. The injected room state does not demonstrate persisted production restoration.

This iteration depends on the existing dirty engine and room foundations. Its exact deltas are recorded as already-applied patches in `docs/superpowers/patches/2026-11-09-norman-sword-world15-{index,room}.patch`; do not apply them again. Verification covers the combined workspace, not a clean checkout of this commit alone.
