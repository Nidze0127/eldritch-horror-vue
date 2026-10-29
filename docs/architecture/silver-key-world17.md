# Lost Carcosa 17: Silver Key and Grotesque Statue

The verified card tests Will, then Lore: success closes the encountered Gate; failed Lore after successful Will loses one Sanity, while failed Lore after failed Will loses two Health. The Statue can prevent the Sanity loss using the Key's Clue discount. The Health branch does not offer the Statue. The complete parsed card tree is checked on draw and continuation, alongside existing physical Artifact and Clue validation and the private encounter checkpoint.

Five engine cases cover the Statue payment, owner and replay rejection, both Gate closures, Health loss and corrupted continuation/content. A two-client room test covers private owner choice, foreign rejection, JSON restore and reconnect. Lethal Health and a free reroll specific to this card remain useful additional coverage.

The implementation and room test depend on pre-existing uncommitted foundations. Their exact already-applied deltas are in `docs/superpowers/patches/2026-10-29-world17-index.patch` and `docs/superpowers/patches/2026-10-29-world17-room.patch`; never apply them again. Reverse checks validate them against the current workspace. Verification covers the combined dirty workspace, not this scoped commit alone.
