# Yuggoth 13: Silver Key and Grotesque Statue

The printed Yuggoth card 13 tests Will, then Lore. A successful initial test followed by failed Lore delays the investigator; the other failed Lore loses three Sanity. Either Lore success closes the encountered Gate. The Statue owner may prevent the three-Sanity loss with the Key's explicit one-Clue discount. Declining leaves the loss and both usage ledgers unchanged.

Admission compares the entire parsed card tree at draw and continuation, and retains the existing physical Key, Statue and Clue inventory checks. Other cards remain guarded. Owner-only decisions survive JSON restoration and actual reconnect; the original Gate and encounter lifecycle remain bound to the private checkpoint.

This change depends on the pre-existing uncommitted engine and room-test foundations. The exact already-applied deltas are `docs/superpowers/patches/2026-10-29-yuggoth-statue-index.patch` and `docs/superpowers/patches/2026-10-29-yuggoth-statue-room.patch`; never reapply them. Verification covers the combined working tree, not this scoped commit alone.
