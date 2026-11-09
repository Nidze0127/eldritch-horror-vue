# Trish, Sword and Silver Key in Dreamlands 21

The Key owner Trish may resolve the verified Dreamlands 21 encounter while holding the unique Sword. The existing exact card tree, physical Clue ledger, Key checkpoint, Gate binding and terminal Key-discard validation remain required. A colocated peer Trish, Trish with Statue, other unsupported possessions and altered card trees remain outside this slice. The original card has a Lore test: success gains two Clues and offers Health to close the encountered Gate or delay; failure loses Health, then tests Observation and may require an Item discard.

Tests cover Trish's two-die reroll with Key discount and physical Clue payment, both tests, success and failure, Item conservation, invalid checkpoints and Gate binding. A real two-client test exercises owner-only decisions, reconnect and Key discard. Its injected room state does not establish production persisted-snapshot restoration.

This change depends on the pre-existing dirty engine and room-test foundations. The exact deltas in `docs/superpowers/patches/2026-11-09-trish-sword-world21-{index,room}.patch` are already applied; never apply them again. Verification covers the combined working tree, not an isolated checkout of this commit.
