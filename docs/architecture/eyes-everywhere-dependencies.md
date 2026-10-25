# Eyes Everywhere: random ambush dependencies

Audit 26 October 2026, baseline389a80d plus historical dirty prerequisites. Yellow09 remains unsupported/transcription_pending; typed Mythos texts remain24/51. This audit implements no new rule.

Actual scan visually inspected: `apps/web/public/cards/mythos/mythos_yellow_09.webp`, SHA2568accdecdc6b05e09ca57a6525892c98ac4664b4d0e7790c65af87ad070178f0d. Each investigator rolls1 die:1–2 loses2 Health and2 Sanity;3–5 a Monster ambushes them;6 no effect. The printed roll is not an Influence/Will/Strength test. Do not add test-success thresholds or ordinary Clue test rerolls to that roll merely because ambush combat later uses tests.

## Reuse boundaries verified in code

| Existing path | Reusable part | Missing integration or incompatible behavior |
| --- | --- | --- |
| index.ts resolveBermudaTriangle | Existing fixed-die Mythos Event precedent | Does not provide serial ambush tests or a yellow09 continuation |
| mythos-prevention.ts | Ordinary Health/Sanity loss checkpoint; Bandages, Whiskey and Statue sources; exact offered-source validation | Caller must bind yellow09, original roll, recipient and remaining seats; resume once after prevention/defeat. Use2/2 simultaneous ordinary loss, not a payment |
| named-ambush.ts namedAmbushStats | Verified Cthulhu Cultist, Deep One and Star Spawn profiles | Explicitly only three named definitions; no random cup selection or other Monster combat text |
| index.ts continueLocationEncounter ambush/ambush_result | Horror then Strength, loss and named outcome branches | Uses pendingLocationEncounter queue and encounter test routing. Cannot relabel Mythos phase/active seat or invent a Research source to reuse it |
| index.ts spawnMonsterFromCup | Physical normal-cup draw precedent | Places a persistent board instance and applies spawn relocation/Curse. These side effects are not an implementation of a random ambush |
| index.ts resolveCombatEncounter / continueBoardCombat | Board combat profile/possession checks and loss reactions | Requires encounter phase and active player, with an on-board instance/checkpoint. Not a Mythos ambush API |
| combat.ts resolveStandardCombat | Pure raw numeric combat calculation | Not an asynchronous owner-reroll/prevention/Monster-text/physical-supply lifecycle |

The normal Monster catalog includes actual special combat text (for example Ghoul's Paranoia after Strength damage and Ghost's damage to itself after a passed Will test). Choosing only the existing three named IDs, filtering unsupported tokens, silently ignoring text, or treating the selected token as a board spawn cannot establish full yellow09 support. Nor may an Epic be substituted for a normal cup draw.

## Implementation acceptance gate

Before designing a live random-ambush slice, inspect the authoritative ambush rule source for physical draw/return timing, empty cup behavior, spawn effects and Monster defeat/damage semantics. This audit has verified the Event face, not those rulebook details; it intentionally makes no ruling about them. Inspect every reachable normal Monster's applicable text and source before widening support. Existing Agency/Wraith source gaps concern their own rules and must not block unrelated source-backed work.

The smallest useful future implementation must be invoked by a real supported caller, not an unused generic calculator. Bind private original Mythos card/icon cursor/Lead order/remaining-seat suffix/current recipient/original die and physical selection. Horror/Strength and owner rerolls need Mythos-aware routing, conservative possession checks, prevention, lethal interruption, JSON restoration and once-only return/completion. Preserve private supply and command/RNG rollback. Reuse existing test/prevention mechanics only after caller validation, including restored pending decisions.

Required RED→GREEN cases include all die branches; multi-seat order and suffix tampering; held prevention and decline; lethal loss before further RNG; both ambush tests and owner rerolls; every newly admitted Monster text; physical cup conservation including failures/shortage; restored card/roll/token substitutions; replay/stale/guest rejection; reconnect and two-client private/public projection. These are acceptance criteria for a later implementation, not tests claimed by this documentation audit.

## Next selection

Do not repeat this audit on unchanged sources. Inspect the remaining independent Mythos faces and select a complete source-backed Event or a live necessary prerequisite. A yellow09 implementation is not approved by this document; unresolved random-ambush semantics are local to that candidate. Heart of Corruption's generic Artifact reward and forced Condition Reckoning remain separate prerequisites, not shortcuts around this one. No global source stall.
