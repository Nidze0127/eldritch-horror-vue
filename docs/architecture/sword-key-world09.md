# Sword and Silver Key in City 09

The scan-verified City of the Great Race 09 tests Will, then Lore on success: passing closes the bound Gate, failure loses two Health. Failing Will offers payment of one Clue or Hallucinations. The unique Sword of Saint Jerome has no effect on either non-combat test. The Key owner may carry it through this exact encounter tree; Norman, Trish, additional colocated Artifacts and invalid physical sources remain guarded.

Engine tests cover the free Key reroll, discounted and physical payment, refusal, Gate and card lifecycle, JSON continuation, foreign decisions and altered sources. The two-client test exercises owner reconnect and private payment using internal fixture injection; this is not production persisted-snapshot restoration. Complete removal of checkpoint provenance remains the documented limitation in `silver-key-checkpoint-evidence.md`.

The implementation and room test depend on pre-existing dirty foundations. Their exact already-applied deltas are `docs/superpowers/patches/2026-11-08-sword-world09-index.patch` and `docs/superpowers/patches/2026-11-08-sword-world09-room.patch`; never reapply them. Verification covers the combined workspace, not this commit in isolation.
