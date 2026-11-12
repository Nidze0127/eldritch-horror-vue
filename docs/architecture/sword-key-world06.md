# Sword and Silver Key in The Past 06

The scan-verified encounter permits the unique Key holder to carry Sword, with or without the unique Statue. Sword has no combat effect here. The complete printed tree remains checked: a successful Lore test closes the encountered Gate before the optional Delay for a terminal physical Spell; a failed Lore test leads to Will and possibly three Sanity loss. Statue prevention and physical or discounted Clue payment retain their existing rules. Norman and colocated Trish interactions remain closed for this slice.

Engine tests cover both branches, Spell and Gate lifecycle, prevention, JSON continuations, source and checkpoint corruption, foreign decisions and random rollback. The two-client reconnect test injects an internal JSON snapshot and does not prove production persisted restoration. Complete removal of all checkpoint provenance remains the limitation described in `silver-key-checkpoint-evidence.md`.

This change depends on existing uncommitted engine and room foundations. Its exact already-applied deltas are `docs/superpowers/patches/2026-11-12-sword-world06-{index,room}.patch`; never apply them again. Verification covers the combined working tree, not this commit in isolation.
