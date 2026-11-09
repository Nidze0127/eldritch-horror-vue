# Trish, Statue and Silver Key on Yuggoth 15

The exact Yuggoth 15 tree allows Trish holding Sword, Statue and Silver Key. Its optional Clue cost leads to Lore; refusal leads to Will. Success closes the encountered Gate; failure gives Hallucinations or loses one Health, respectively. Neither Sword nor Statue triggers on this card. Unique physical sources, the private encounter checkpoint and the existing Trish and Gate validation remain mandatory. Peer Trish with Statue remains outside this slice.

This change depends on the pre-existing dirty engine and room-test foundations. The exact changes to those files are stored as already-applied `2026-11-09-trish-statue-world15-{index,room}.patch` in `docs/superpowers/patches`; never apply them again. Checks cover the combined working tree, not the scoped commit in isolation. The reconnect fixture injects internal state and does not establish production persisted-snapshot restoration.
