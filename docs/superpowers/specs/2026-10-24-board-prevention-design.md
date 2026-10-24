# Standard board combat loss continuation

Intent: make the existing FIGHT_MONSTER path honor printed Whiskey/Bandages ordinary loss prevention before defeat. Horror resolves before Strength RNG. No Statue admission or new packages.

Approaches: suspending after the monolithic calculator is invalid because Strength has already rolled. A new generic combat engine is unnecessary. Selected: reuse resolveStandardCombat twice (Horror-only, Strength-only), retaining the exact physical Monster and caller progression in a private serializable checkpoint. Reuse existing physical Item offer/binding helpers with a distinct combat continuation.

The combatant may carry only the exact implemented discard-prevention Items; other carried Assets retain the existing closed boundary. Existing Artifact/Spell boundaries are not broadened. Colleagues on the same space may prevent losses with existing eligible Items. Each stage offers full/up-to-two, one-point or decline, then applies remaining loss once. Horror defeat stops before Strength. Strength damage to investigator and Monster remains simultaneous; Monster return occurs once after Health prevention, including simultaneous defeat. Normal pool versus set-aside/epic behavior is retained.

Bind source, actor, location, turn, Monster instance/definition/damage/toughness, skills/threshold and expected Health/Sanity. Revalidate before restored decisions, including decline, and before RNG. Loss declines reset between distinct Horror/Strength effects. Owner-only decision options and checkpoint remain private; JSON and server manual clone preserve continuation. Mark encountered and advance only when final combat finishes, retaining existing direct resolveCombatEncounter helper semantics. Invalid decisions leave input unchanged.

Tests: no Strength RNG while Horror pending, lethal rescue/decline, partial prevention, colleague ownership/privacy, JSON, stale physical source/Monster/skills, Health prevention with simultaneous kill, set-aside conservation, no-source/no-loss/no-check and existing encounter progression. Real room accept/decline with reconnect. Sequential lint/typecheck/test/build and default/Norman/Spell Playwright.

Self-review and self-approval: requirements and current code cross-checked; user delegated design approval. Cthulhu stays23/24; on-gain and Artifact reaction work remain separate.
