# Non-Key Sword in The Abyss 23

The printed Abyss 23 encounter tests Observation; success improves Will before Strength -1 and either closes the encountered Gate or grants Back Injury. Failure grants Leg Injury before Will, whose failure loses one Health and one Sanity. The Sword affects Combat Encounters only. This narrow slice supports the exact verified tree for a non-Norman owner with the unique Sword, no Silver Key, no colocated Trish or other Artifact, and valid physical Clues. It uses the private Sword checkpoint for paused tests and preserves the Gate and encounter-card lifecycle. Complete removal of all provenance signals remains indistinguishable from a legacy state.

Engine coverage includes branches, physical Clue reroll, JSON restore, altered checkpoint, Gate, source, content and inventory, and unsupported boundaries. A two-client socket test checks private choices, unauthorized intent, internal restore and reconnect; injected setup does not establish durable persisted restoration.

The index and room test already contained uncommitted foundations. Exact **already-applied** changes are stored in `docs/superpowers/patches/2026-11-19-nonkey-sword-world23-{index,room}.patch`; never apply them twice. The scoped commit depends on those foundations, and verification covers the combined working tree rather than an isolated checkout.
