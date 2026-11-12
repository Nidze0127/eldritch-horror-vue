# Norman, Sword and Silver Key in The Past 06

The verified 06 tree permits Norman to carry the unique Sword and Silver Key, with or without Statue. Lore success closes the encountered Gate before the terminal optional Delay for a physical Spell; failure leads to Will and potentially three Sanity loss. Sword has only combat effects. Norman's Sanity payment remains a cost, while Statue can prevent the encounter loss. Co-located Trish remains guarded.

Tests cover the real investigator and starting Spell, both branches, physical and discounted Clue, Norman's payment, Statue, source and checkpoint corruption, and Gate lifecycle. The two-client reconnect test injects a JSON snapshot and substitutes investigator identity without starting possessions; it does not establish persistent-storage restoration. Complete removal of checkpoint provenance remains a known limitation.

This depends on existing uncommitted foundations. Exact deltas in `docs/superpowers/patches/2026-11-12-norman-sword-world06-{index,boundary,room}.patch` are already applied; never reapply them. Verification covers the combined working tree, not this commit alone.
