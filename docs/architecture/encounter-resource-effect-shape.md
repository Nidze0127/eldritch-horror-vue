# Encounter resource effect shape

The shared encounter parser rejects additional properties on Health and Sanity loss and recovery effects instead of silently discarding them. In particular, an unsupported qualifier on an Other World loss or optional cost must reject the encounter before its draw, rolls, or state changes. This is a content-integrity guard, not a new supported card or a network-input feature. Canonical Other World content already uses the two-field form. Other effect kinds are not covered by this change.

The parser file was already dirty. The exact integration delta is recorded as an **already-applied** patch at `docs/superpowers/patches/2026-11-07-resource-shape-parser.patch`; never apply it again. The change depends on the pre-existing working-tree foundation, and verification covers that combined workspace, not the scoped commit in isolation.
