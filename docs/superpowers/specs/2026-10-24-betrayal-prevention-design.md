# Unexpected Betrayal prevention design

Self-approved under the automation mandate, 2026-10-24. Actual mythos_green_11, Bandages and Whiskey scans viewed: each Ally holder loses3 Health and discards1 Ally; Bandages may prevent up to2 Health for an investigator on its space. Whiskey has no Health effect.

Goal: extend the existing live ordinary-loss reaction to this caller while retaining the exact selected Ally, original card, recipient and remaining seat order. Non-goals: Statue admission, other callers, packages, new protocol/UI, awakening.

Approaches: immediate damage cannot offer prevention; a global damage rewrite is broader than necessary; choose a private caller-bound checkpoint using MythosLossCheckpoint plus allyAssetId. Existing generic decision remains owner-only, sources living/same-space/unique. Bind Ally before pausing, revalidate exact held Ally and physical uniqueness on every restored resolution including decline, before consuming Bandages. Apply remaining0..3 Health, discard Ally once even if all loss prevented or lethal, clear checkpoint before defeat/next seat. Preserve events, JSON/manual private clone and rollback. Existing public pendingUnexpectedBetrayal retains seat order; no new public fields.

Test success/full/partial/decline, no source, wrong owner/privacy, stale source and Ally/card/lifecycle after JSON, lethal defeat and next seat, awakening rescue/rollback. Real room reconnect must preserve choice and Ally until completion, then once-only discard. Self-review: same loss checkpoint is private, physical uniqueness prevents duplicate discard, no new input shape; approved.
