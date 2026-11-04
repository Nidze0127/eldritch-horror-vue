# Wither during Silver Key Other World encounters

The printed Wither front applies during Combat Encounters. A Silver Key owner holding Wither could start Other World 02, but its continuation incorrectly applied the combat Spell guard and stranded the encounter. The continuation now uses the encounter Spell boundary only for the Key owner when no current or queued ambush exists. Protective and encounter Spells remain guarded; combat and other encounter families keep the prior boundary. The existing Silver Key checkpoint and ambush validation are still required. This does not implement Wither casting or admit new cards.

The engine test exercises the free Key reroll, JSON continuation, physical Gate closure and card discard, plus protective and encounter Spell entry guards. A real two-client room test reconnects the owner, finishes the encounter, and checks private data is not sent to the peer. It does not test persisted room snapshots.

This depends on pre-existing dirty foundations. The exact integration deltas in `docs/superpowers/patches/2026-11-04-wither-world-index.patch` and `docs/superpowers/patches/2026-11-04-wither-world-room.patch` are already applied; do not apply them again. Verification covers the combined working tree, not this scoped commit in isolation.
