# Self Trish, Statue, Sword and Silver Key in The Abyss 23

The Key owner Trish may resolve the exact Abyss 23 tree while holding the Sword and Grotesque Statue. The existing physical Clue ledger, unique Artifact sources, checkpoint and Gate guards remain required; peer Trish and foreign Artifacts remain unsupported. On the failed Will branch the Statue may prevent Sanity loss, while Health loss remains. Its Clue payment shares the Key's once-round discount with Trish's reroll.

Engine tests cover both payment orders, physical Clue conservation, the encounter branches, defeat and tampered checkpoint, Gate, source and queue. A two-client reconnect test covers the private Trish reroll, but does not reach the Statue reaction. It injects internal state and does not demonstrate production persisted restoration. Independent review verified the card scans and guard.

This iteration depends on existing uncommitted engine and room foundations. The exact deltas in `docs/superpowers/patches/2026-11-10-self-trish-statue-world23-{index,room}.patch` are already applied; do not apply them again. Verification covers the combined working tree, not this commit in isolation.

A further two-client test reconnects at the Statue reaction after Trish pays a physical Clue, rejects a foreign command and missing checkpoint, and verifies the Key payment, Health and Sanity consequences, card discard, retained Gate, privacy and replay rejection. The room test injects internal state and does not prove production persistence. Its exact room delta is already applied in `docs/superpowers/patches/2026-11-10-self-trish-statue-reconnect-room.patch`; do not apply it again. It depends on the existing uncommitted room foundation.
