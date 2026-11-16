# Norman, peer Trish and Gate Box in Dreamlands 07

Norman holding Silver Key and Sword can resolve Dreamlands 07 while the unique Gate Box is held by the living colocated peer Trish. Gate Box adds one die to each test; Trish chooses whether to allow her two-die reroll, and the Key holder pays the selected physical Clue or Sanity cost. Trish gains no Clue when Norman closes the Gate. The exact encounter tree, physical holdings, Gate and private checkpoint remain validated. Other holders, Statue with Trish, and other combinations remain outside this slice.

Engine tests cover consent and refusal, both failure branches, Clue and Sanity payments, fixed dice pools, refreshed Key rerolls, invalid restored state and boundaries. The two-client reconnect test verifies private consent and the internal restoration boundary using injected identity and inventory; it does not establish production persistence or starting setup. Complete removal of all Key provenance remains the limitation in silver-key-checkpoint-evidence.md.

This change depends on pre-existing dirty foundations. The exact integration deltas in docs/superpowers/patches/2026-11-16-norman-trish-box-{index,room,boundary}.patch are already applied; never reapply them. Verification covers the combined workspace, not a clean checkout of this scoped commit alone.
