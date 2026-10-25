# Ancient Guardians executable Event

## Intent and source
Continue useful base-game implementation independently of the Agency evidence gate. Author visually inspected apps/web/public/cards/mythos/mythos_yellow_21.webp: spawn 2 Monsters on the Active Expedition space. This is a spawn, not combat or damage. No new Monster text is inferred.

## Approaches
Selected: reuse spawnMonsterFromCup twice, with the existing Expedition inventory validator and scoped random transaction. This preserves physical tokens and modeled spawn effects. A separate spawn implementation would duplicate lifecycle rules. Waiting for Agency would block unrelated verified content without a dependency.

## Contract
Only the existing Lead-authorized ADVANCE_MYTHOS at the completed printed-icon cursor executes the Event. Require an initialized conserved Expedition deck, canonical active site matching its top and valid catalog/map before randomness. Require an initialized Monster cup (empty is valid). Draw at most two physical normal Monsters, stopping when the cup empties, with distinct instance IDs and existing spawn relocation/Curse handling. Monsters with unsupported spawn effects still reject; the entire Event, including a successful first spawn, is atomic. Retained deterministic draw/ID queues roll back on failure where context checkpoints exist. Missing random input returns the existing error rather than throwing.

One accepted command increments version once, clears the current card/cursor, and opens the existing replacement window. Preserve the Expedition deck/marker, unrelated board Monsters and private cup multiplicity. JSON restoration before execution, room synchronization and reconnect after completion must not repeat spawns. No network/protocol/UI changes or hidden cup/deck disclosure.

## Constraints and exclusions
Inline current branch/directory; no new packages, worktree, push, merge, publication or schedule change. Existing dirty source/test foundations stay outside the commit; commit only own exact already-applied patches with reverse checks. New files may be committed whole. Checks describe the combined workspace, not a clean checkout without prerequisites. No Agency, awakening, Reckoning expansion or overall session readiness claim.

## Self-review and approval
The complete printed Event fits existing spawn and Expedition contracts; two-token limit, shortages, unsupported second draw, relocation/Curse, malformed setup, replay and public/private boundaries map to tests. Self-approved under the user's explicit delegation. One independent fresh-context final review follows implementation.
