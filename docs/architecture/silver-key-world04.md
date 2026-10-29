# Other World 04 with Silver Key and Statue

The scan-verified Lost Carcosa 04 tree is admitted when the Silver Key owner also holds the Grotesque Statue. Its Lore -1 success closes the encountered Gate before offering Delay for two physical Clues; failure tests Influence and advances Doom on failure. There is no Sanity loss or Clue cost on this card, so the Statue does not react. Existing Key reroll, physical inventory, Gate lifecycle, Doom preflight and private checkpoint guards remain in force.

The engine regression covers Gate recycling, physical Clue gain, restored owner choice, foreign choice rejection, queue tampering, replay and Doom progression. A two-client room test covers the closed-Gate choice, JSON restoration, foreign rejection and reconnection. The general Other World suite covers the card's baseline branches; further combination-specific coverage of already Delayed, physical Clue rerolls and awakening boundaries would be useful.

This change depends on pre-existing dirty engine and room test foundations. Its exact already-applied deltas are `docs/superpowers/patches/2026-10-29-world04-index.patch` and `docs/superpowers/patches/2026-10-29-world04-room.patch`; do not apply them again. Verification covers the combined workspace, not this scoped commit alone.
