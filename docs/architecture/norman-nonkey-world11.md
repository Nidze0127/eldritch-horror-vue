# Norman without the Silver Key in Great Hall 11

The exact scan-verified Great Hall tree now permits Norman without the Key. Lore success leads to Will and closes the encountered Gate or delays him; Lore failure offers a physical Clue payment or Amnesia. Norman can substitute one Sanity once per round for a Clue, including for a test reroll. The original Gate, physical Clues, card and private encounter checkpoint remain bound. A living peer Trish on the same space remains rejected before drawing and on continuation in this slice.

The engine tests use Norman's starting Spell and cover payment, reroll usage, both Will outcomes, Amnesia, changed content and corrupted checkpoint/Gate/queue. A real two-client reconnect test rejects a foreign decision and a corrupted seal, then resumes the Sanity payment. Its shared fixture returns Norman's starting Spell to the deck and injects state, so it does not demonstrate production persisted-snapshot restoration or starting possession setup. Complete deletion of all checkpoint provenance remains a known limitation.

This change depends on the pre-existing dirty working-tree foundations. Its exact **already-applied** deltas are `docs/superpowers/patches/2026-11-15-norman-nonkey-world11-{index,room,substitution}.patch`; never apply them again. Verification covers the combined working tree, not a clean checkout of this scoped commit alone.
