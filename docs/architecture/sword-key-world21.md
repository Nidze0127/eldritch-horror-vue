# Dreamlands 21 with Sword and Silver Key

The exact scan-verified Dreamlands 21 encounter admits a unique Sword and Silver Key held by the investigator. On Lore success, two physical Clues are gained; spending Health closes the original Gate, otherwise the investigator is delayed. On failure, Health is lost and a failed Observation requires discarding one Item. The Sword has no Combat effect here but is a valid physical discard target.

A terminal discard of the Key can finish with the Sword still held: only the already-validated atomic continuation permits this, with the unique Sword checked again. Gate, card, supply and checkpoint validation remain in force before the discard; a failed recycle rolls back and no pending continuation may escape. Norman, colocated Trish and additional Artifacts remain guarded in this slice. Engine tests exercise both targets, both success choices, corruption and recycling; the two-client reconnect test injects engine state and does not establish production persisted-snapshot restoration.

This depends on existing uncommitted foundations. Exact already-applied integration deltas are in `docs/superpowers/patches/2026-11-09-world21-sword-index.patch` and `docs/superpowers/patches/2026-11-09-world21-sword-room.patch`; never apply them again. Checks cover the combined workspace.
