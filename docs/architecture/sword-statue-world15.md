# Sword, Statue and Silver Key on Yuggoth 15

The exact verified Yuggoth 15 tree admits a non-Norman owner holding the unique Sword, Statue and Silver Key. The printed Clue payment leads to Lore; refusal leads to Will. Success closes the encountered Gate; failure gives Hallucinations or loses one Health. Neither Sword nor Statue activates on this card. Norman with this combination, Trish and foreign Artifacts remain guarded.

Engine tests cover physical Clue payment, Key discount, refusal, both results, unique sources, checkpoint tampering and Gate lifecycle. A two-client reconnect test checks owner-only payment, foreign command rejection and invalid internal restoration. Its injected fixture does not demonstrate production persisted restoration. Independent review verified the original card scans and identified test weaknesses that were corrected.

This iteration depends on the existing dirty engine and room foundations. Its exact deltas are recorded as already-applied patches in `docs/superpowers/patches/2026-11-09-sword-statue-world15-{index,room}.patch`; never apply them again. Verification covers the combined working tree, not an isolated checkout.
