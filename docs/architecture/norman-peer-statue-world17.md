# Norman and peer Trish in Lost Carcosa 17

The exact verified Lost Carcosa 17 encounter now permits Norman holding Silver Key, Sword and optionally Statue with one colocated Trish. The existing peer consent flow applies to Norman's Sanity substitution. Sword has no combat effect on this card; Statue can prevent the failed Lore branch's Sanity loss. Existing tree, Artifact, physical Clue, Gate and checkpoint validation remain in force.

Engine tests cover consent and refusal, once-round Norman usage, physical Clue preservation, both Gate outcomes, and invalid Gate, peer, Sword, Statue and checkpoint before RNG. The two-client test checks decision ownership changes, reconnect, foreign rejection and invalid checkpoint. It injects internal state and does not establish production persisted-snapshot restoration.

This iteration depends on the existing dirty workspace foundation. Its exact already-applied changes are stored in `docs/superpowers/patches/2026-11-09-norman-peer-statue-world17-{index,room,old-test,norman-test}.patch`; never reapply them. Verification covers the combined working tree, not an isolated checkout of this commit.
