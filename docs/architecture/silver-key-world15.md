# Other World 15 with Silver Key and Statue

The Yuggoth 15 scan specifies an optional one-Clue payment: Lore closes the Gate on success or gains Hallucinations on failure. Declining leads to Will, closing the Gate on success or losing one Health on failure. The exact complete parsed tree is checked before draw and continuation; existing private checkpoint, physical Clue and Artifact inventory, and Gate lifecycle guards remain in force. There is no Sanity loss to trigger the Statue.

Engine coverage includes discount and physical payment, both test outcomes, restoration, foreign and replay rejection, tampered payment and post-payment state, altered content, and Gate recycling. The two-client test reconnects the owner and completes the restored encounter.

This change depends on pre-existing uncommitted source and server-test foundations. The exact already-applied deltas are in `docs/superpowers/patches/2026-10-29-world15-{index,room}.patch`; never apply them again. Verification covers the combined working tree, not this commit in isolation.
