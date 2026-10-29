# Restored Other World Spell boundary

Other World queues restored without a Silver Key checkpoint could bypass the initial draw guard and process a Spell gain before another instruction. The remaining-queue validation now applies the same conservative nonterminal Spell boundary before a decision consumes a cost or randomness. It checks nested branches and subsequent queue entries; terminal Spell rewards remain available. This is a fail-closed integrity boundary for server-side restoration, not a client-accessible queue edit. It does not implement Great Hall 20 or Spell timing windows, and does not validate historical provenance of arbitrary non-Key queues.

The change depends on the existing dirty engine and room test foundations. The exact already-applied deltas are `docs/superpowers/patches/2026-10-30-restored-world-spell-{index,room}.patch`; never reapply them. Checks cover the combined workspace, not a clean checkout of this scoped commit alone.
