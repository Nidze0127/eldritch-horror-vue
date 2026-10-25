# Ancient Guardians

25 October 2026, baseline a66e856 plus historical applied prerequisites.

The author visually inspected apps/web/public/cards/mythos/mythos_yellow_21.webp, SHA256 2606894d2fbb994388ff751ef89b7de7ad45ba04fed9a15ce2997413f01946b8: spawn two Monsters on the Active Expedition space. The existing Lead-authorized ADVANCE_MYTHOS now executes this typed Event after its three printed icons. There are 18 typed printed Mythos effects out of 51; this is not certification of complete Mythos/Reckoning or whole-session support.

The Event validates the conserved physical Expedition inventory, matching public active site, catalog and map before drawing. The Monster cup must be initialized; an empty cup is valid, and a one-token cup spawns only that token. It calls the existing physical spawn handler up to twice, preserving supported relocation/Curse effects and rejection of unsupported spawn effects. Each normal instance gets a distinct ID. Existing Monsters and the Expedition deck/discard/marker remain unchanged. Monsters redirected by their own spawn effect can end on another space.

A failed second spawn rolls back the whole Event and retained deterministic token/ID inputs when context checkpoints exist. One successful command increments version once, clears the revealed card/cursor and opens the existing replacement window. Missing setup, corrupted icon cursor, unsupported drawn content and exhausted random input do not commit a partial first spawn. The scoped transaction reuses the existing Expedition random wrapper; its existing RANDOM_INPUT_REQUIRED error wording is retained.

Pure tests cover zero/one/two/more supply, physical conservation, current Expedition after earlier cards, relocation/Curse, malformed setup before RNG, guest/timing rejection, JSON, rollback and retry. Real two-peer room tests cover restored Expedition setup, server-owned deterministic draws, atomic failure/retry, public synchronization, hidden cup/deck, owner reconnect and no replay. No protocol, UI, package, broader Monster ability or Agency admission is introduced.

Independent clean-context final review found no substantive issues; engine18/18 and content6/6 independently passed, both patches reverse-check. Final sequential lint/typecheck/build5/5, test8/8 (engine2192, content166, protocol23, server360); default/Norman/Spell Playwright7/2/2. A dedicated stale-version envelope assertion remains an optional coverage improvement; the new room test proves repeated-command rejection, while the production stale-version guard is unchanged.

The pre-existing dirty index.ts and GameRoom.test.ts foundations are excluded from the scoped commit. Their exact own deltas are saved as already-applied docs/superpowers/patches/2026-10-25-ancient-guardians-{index,GameRoomTest}.patch; never apply these twice. Reverse-check them against the combined workspace. Full verification covers that workspace, not a clean checkout missing historical prerequisites.

Next work should select another source-backed executable slice independently of the Agency evidence gate. Buying Information is a candidate after auditing the printed Influence test, active-test/reroll continuation and physical Clue award. That orientation is not pre-approved implementation. Missing special Monster reverses block the Agency slice only.
