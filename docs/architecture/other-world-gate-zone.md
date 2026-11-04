# Other World closed Gate zone

During a pending Other World encounter, closing the bound Gate puts it in the Gate discard. If the Gate stack is empty, the entire discard is shuffled into the stack and the discard becomes empty. A restored continuation is rejected if its closed Gate is in the stack while another Gate remains discarded. This check applies equally to encounters without Silver Key; it does not prove provenance when the discard is empty.

The server validates restored room state before applying it. The engine also rejects an invalid continuation before resolving a decision. Existing Key checkpoints provide additional binding. This change does not admit new encounter cards or implement additional investigator abilities.

The multiplayer test depends on the existing dirty `SilverKeyOtherWorld.test.ts` foundation. Its exact delta is recorded as an already-applied patch in `docs/superpowers/patches/2026-11-04-gate-zone-room.patch`; do not apply it again. Verification covers the combined working tree.
