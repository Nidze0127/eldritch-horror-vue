# Norman, Statue and peer Gate Box in Dreamlands 07

Norman holding the unique Silver Key, Sword and Grotesque Statue may resolve the exact Dreamlands 07 tree when a living colocated peer holds the unique Gate Box and Trish is absent. Gate Box adds one die to both tests; because Norman closes the Gate, its peer holder gains no Clue. The Statue does not prevent Norman's Sanity payment or either printed failure. Physical Clue payment, the Key discount and its free reroll remain independent. Existing exact-tree, physical source, Gate lifecycle and private checkpoint validation remain required.

Engine tests cover both failures, reroll payments, fixed pools, restored state and source corruption. The two-client reconnect test covers private owner decisions, unauthorized commands, missing checkpoint and closure. It injects identity and inventory and does not prove starting setup or durable persistence. Complete removal of all Key provenance remains the limitation described in silver-key-checkpoint-evidence.md.

This iteration depends on pre-existing dirty working-tree foundations. The corresponding 2026-11-16-norman-peer-statue-box-*.patch files are exact already-applied deltas; never apply them again. Verification covers the combined working tree, not the scoped commit alone.
