# Self Trish, Sword and Silver Key in The Past 06

The exact verified 06 tree supports the Key holder as Trish carrying the unique Sword, optionally with Statue. Lore success closes the encountered Gate before the optional Delay for a physical Spell; Lore failure leads to Will and potentially three Sanity loss. Sword has no noncombat effect here. Existing physical Clue, Key discount and checkpoint protections apply. A colocated peer Trish remains guarded for this combination.

Engine tests cover physical and discounted Clue payments, both tests and outcomes, Statue prevention, Gate and Spell lifecycle, invalid sources and restored checkpoint tampering. The two-client reconnect test injects a JSON snapshot and substitutes investigator identity without starting possessions; it does not establish persistent-storage restoration. Complete removal of checkpoint provenance remains a known limitation.

This iteration depends on pre-existing uncommitted engine and room foundations. The exact deltas in `docs/superpowers/patches/2026-11-12-self-trish-world06-{index,boundary,room}.patch` are already applied; never reapply them. Checks cover the combined working tree, not this commit alone.
