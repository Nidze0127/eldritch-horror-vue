# Agency Quarantine purchase guard

25 October 2026, baseline c2adb6f plus historical applied engine/server prerequisites.

Agency Quarantine remains unsupported. Its selection in acquire_assets_purchase now fails with ASSET_CONTENT_MISSING before Bank Loan draws, payment, Reserve changes or paid Service queue entry. Both direct and mixed purchases share this boundary. The owner retains the same decision and can retry with supported cards. An unselected Agency can remain in Reserve, and the normal buy-nothing optional Reserve discard can remove it.

This closes the inert-held-Agency bug recorded in agency-dependencies.md. It implements no Monster damage, defeat rewards, immunity, Mystery hooks or Agency printed ability. Six of seven Services have scoped purchase support; General12 and encounter-origin Service continuation stay closed.

Tests exercise real ACQUIRE_ASSETS then private RESOLVE_DECISION, JSON restoration, direct/mixed order with/without Loan, no mutation/no RNG, supported retry, guest denial and optional Reserve discard. Live two-client tests restore and reconnect before rejection and verify public retry synchronization.

Historical dirty index.ts and GameRoom.test.ts are not committed whole. Own already-applied zero-context deltas are in docs/superpowers/patches/2026-10-25-agency-purchase-guard-{index,GameRoomTest}.patch; reverse --check --unidiff-zero verifies them. Never apply these twice. Verification covers the combined workspace, not a clean checkout missing prior applied prerequisites.

Next: complete Agency vertical damage/reaction design after actual Monster rule-back evidence. Preserve the audit's living-player toughness predicate, Cultist profiles, Epic immunity/conditional toughness, physical return destinations, general versus combat-only defeat reactions and paid lifecycle. Existing damage callers exclude Wraith; do not add an unused reaction helper. Encounter-origin Services follow all seven complete purchase abilities.
