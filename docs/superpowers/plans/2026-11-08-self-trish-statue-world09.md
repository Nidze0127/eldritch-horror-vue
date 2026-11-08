# Self Trish with Sword, Statue and Silver Key in City 09

The previously scan-verified City 09 tree has Will then Lore, with Gate closure on success, two Health loss on failed Lore, and a Clue payment or Hallucinations on failed Will. The exact-tree and unique physical Sword, Statue and Key checks remain required. This combination adds no Sanity loss for the Statue to prevent.

A focused test first failed with ENCOUNTER_UNSUPPORTED. The guard now admits self Trish with all three validated Artifacts. Engine coverage includes physical and discounted two-die rerolls, payment and Gate/card lifecycle, tampered checkpoint, Gate, Clue, Sword and Statue, duplicate Statue, duplicate Trish and altered tree. A two-client test covers private owner decision, foreign rejection, reconnect and Gate closure; its injected state is not production persisted restoration. Independent review found no remaining material issues.

Lint, typecheck, serial full tests and build passed, as did the targeted room test and Playwright default, Norman and Spell. Verification uses the combined dirty workspace. The exact index and room deltas are already applied and stored in `docs/superpowers/patches/2026-11-08-self-trish-statue-world09-{index,room}.patch`; never apply them again. They depend on the existing dirty foundation.
