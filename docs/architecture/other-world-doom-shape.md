# Other World Doom effect validation

The Lost Carcosa 04 failure branch advances Doom by one. Its `doom_advance` effect now rejects extra JSON fields instead of silently dropping them; the canonical effect remains accepted. This is malformed-content validation, not a claim that the printed card is wrong. The engine test checks rejection before a die roll or state change, and the two-client room test checks the rejected command leaves room state unchanged. It does not establish production persisted restoration or room RNG rollback.

The parser and room test were already dirty. Their exact deltas are recorded as already-applied patches in `docs/superpowers/patches/2026-11-07-doom-shape-{parser,room}.patch`; do not apply them again. This commit depends on the existing dirty foundation and verification covers the combined workspace, not the commit in isolation.
