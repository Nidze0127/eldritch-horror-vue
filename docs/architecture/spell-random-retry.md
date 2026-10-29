# Random Spell retry bound

Random Spell gains return an already-held kind to the supply and reshuffle before retrying. A valid shuffle can repeatedly leave that duplicate on the bottom, so an unbounded loop can stall the authoritative room. After 256 duplicate reshuffles, the gain now fails with `SPELL_RANDOM_INPUT_INVALID`; it does not select a replacement card or change the game state. Even a valid random sequence can reach this operational limit. Successful draws still follow the normal retry rule.

Necronomicon's two gains share a random checkpoint when the context provides one, so an error in either gain rolls back its random input as well as leaving state and payment unchanged. Contexts without checkpoint support cannot restore external randomness. The same limitation applies to other callers without a transactional context.

This is a prerequisite, not support for Great Hall 01. That encounter still needs its generic physical Spell reward, quoted optional Clue cost, Gate/checkpoint validation and multiplayer coverage. The index change depends on the existing uncommitted foundation; its exact already-applied delta is in `docs/superpowers/patches/2026-10-29-spell-retry-index.patch`. Do not reapply it.
