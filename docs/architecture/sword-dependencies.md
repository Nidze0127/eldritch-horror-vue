# Sword of Saint Jerome: complete combat dependency

Audit against c4fd9da plus historical applied workspace prerequisites. Documentation only: Sword is not admitted. Artifacts remain 7/14, Mythos 28/51 and Cthulhu 24/24; Heart of Corruption remains closed. Do not filter random Artifact rewards to supported cards.

## Printed source

Author visually inspected apps/web/public/cards/artifacts/sword_of_saint_jerome.webp, SHA256 978F59F97DBCC5AA0A330581E36D7CCC23D4786EB7222CEC2CBF6705C0B9AE33. Traits Item, Weapon, Magical. Both printed abilities match packages/content/src/artifacts.ts: +2 Will and +5 Strength during Combat Encounters; recover 1 Sanity when defeating a Monster during a Combat Encounter. No action, cost, on-gain effect or once-round limit is printed. Canonical content has no executable Sword descriptor yet.

## Existing machinery and missing integration

| Boundary | Existing behavior | Full Sword requirement |
| --- | --- | --- |
| skill-tests.ts calculateDicePool | Takes the highest nonnegative itemBonuses value, adds otherBonuses separately, minimum one die | Reuse Item bonus channel. Sword bonuses are neither improvements nor an additive aura. Do not add them to every Will/Strength test. |
| combat.ts StandardCombatInput / resolveStandardCombat | Already accepts willItemBonuses and strengthItemBonuses and feeds the shared calculator | No new raw dice primitive needed. Actual caller must pass verified held Sword bonuses. Preserve missing-check semantics, condition threshold and lethal Horror-before-Strength ordering. |
| index.ts resolveCombatEncounter | Builds raw input without Item bonus arrays; boardCombatAssetsSupported admits narrowly supported prevention Assets plus supportsEncounterArtifacts | Exact Sword definition/unique living holder must pass applicability and contribute both arrays before the first roll. Keep unrelated Asset/Spell/Monster guards. |
| BoardCombatCheckpoint, boardCombatBinding, validBoardCombat | Serializes input/result/stage and binds player resources, investigator, living roster and Monster content; possession applicability rechecked, but binding does not include Artifact identity/descriptor | Bind the source and its computed contribution across Horror/Strength prevention and JSON restore. Definition tampering or source removal must not retain an unearned pending bonus/reward. Legitimate prevention consumption must still resume. |
| continueBoardCombat strength completion | Applies Monster damage, returns defeated physical token with required shuffle, emits MONSTER_DEFEATED, applies investigator Health loss, completes encounter | Add recovery exactly once for an actual combat defeat, capped by printed investigator Sanity. Preserve return/shuffle failure rollback and target ordering. Explicitly source and test simultaneous investigator/Monster defeat timing before choosing recovery placement. |
| namedAmbushStats / encounter queue ambush expansion | Verified Deep One/Star Spawn/Cthulhu Cultist produce ordinary Will/Strength test nodes, Horror effect and ambush_result | Retain an explicit validated combat context through expansion. The initial ambush node disappears; generic test nodes currently lack a combat scope discriminator. Ordinary encounter skill tests must never inherit Sword bonuses. |
| continueLocationEncounter test / ActiveTest reroll | Generic test calculator uses otherBonuses; Clue/Asset reroll choices serialize the generic test and remaining queue | Pass Item bonus only for bound ambush checks; restore and revalidate source/context before reroll or result. Existing owner, original card/deck/marker/Gate and final-success bindings remain required. |
| ambush_result | Compares final successes with toughness, emits NAMED_MONSTER_AMBUSH_RESOLVED, inserts defeated/notDefeated branch, applies Health loss | Recover once on victory during the ambush, with no board token/cup mutation. Distinguish combat victory from encounter reward and preserve branch/reward ordering through restore and lethal loss. |
| supportsEncounterArtifacts / supportsEncounterAssets / validateEncounterDynamicInstructions | Sword rejected at entry and recursive remaining-queue validation; expanded ambush_result is rechecked | Admit only exact supported definition/physical identity after both effects are implemented. The holder may legitimately discard the Item in an earlier encounter branch; later checks must use actual holdings, not resurrect the source. |

The pure raw combat function is not the only authoritative path: adding its arrays alone would leave every named ambush unchanged. Conversely, putting Sword into generic encounter otherBonuses would incorrectly improve unrelated checks and bypass Item stacking.

resources.ts already provides pure recoverResource(current, maximum, amount); applyLocationEncounterEffects already uses it for positive recovery and emits INVESTIGATOR_RECOVERED. Reuse this arithmetic/event convention with authoritative maxSanity rather than introducing a second resource primitive. These existing helpers do not establish the missing combat-trigger timing.

## Acquisition and independent applicability

Inspect all six supportedArtifact call sites together: validateNamedArtifactGain; validatePuzzleBoxTest carried and next-draw checks; validateTomeAction; validateArtifactTestAssets; Ruby USE_ARTIFACT_ABILITY. Existing named search, discard/recycle and Puzzle Box acquisition already conserve physical Artifacts. Sword has no on-gain effect. Reuse those paths after the full ability is executable; do not grant it through a special bypass.

artifactPhysicalIds includes deck, discard, current and defeated holdings. Require one exact canonical definition and one physical Sword wherever its contribution is admitted. Include same-holder and companion duplicates. Tome and Ruby source command IDs remain restricted; Sword introduces no component command.

validateArtifactTestAssets can classify a verified Sword as irrelevant to Action Tome tests; it must not add combat bonus to Lore. validateSpellTestApplicability currently admits only a unique Mask among held Artifacts, and otherWorldPossessionsAreSupported separately admits only a unique Mask for all living same-space holders. Completion of Sword combat does not automatically remove those independent gates. Decide narrowly whether to classify Sword as irrelevant for existing non-combat flows, with restored identity tests; leave unsupported Spell/Other World/companion abilities guarded. No general possession admission follows from acquiring Sword.

apps/web/app/app.vue already displays Artifact holdings and combat choices; Sword needs an accurate passive label rather than a new action button. Dice, recovery, victory and conservation remain server-owned. Room projection must expose only ordinary public results/resources, never hidden cup/deck order or private checkpoint bindings.

## Next full implementation and required RED/GREEN cases

Next iteration should write an implementation spec/plan for the complete Sword, not repeat this audit or implement an unused primitive. First settle recovery timing from local reference rules, including simultaneous defeat; preserve already supported Monster limits. Flute/Wraith/green09/yellow19 source questions remain local and are not reopened by this audit.

- Exact typed descriptor, malformed/missing/duplicated definitions and physical copies across deck/discard/seat/defeated holdings. Nonholder, companion-only, defeated/eliminated holder cannot lend bonuses or recover.
- Board combat Will +2 and Strength +5 use highest Item channel, improvements and Blessed/Cursed thresholds; no Horror means no Will roll. Surviving Monster gives no recovery; actual defeat recovers once up to maximum, including each separately defeated target. Horror defeat prevents Strength/recovery. Source-backed simultaneous Health defeat behavior is explicit.
- Named Deep One/Star Spawn/Cthulhu Cultist ambushes get only their actual combat checks modified. Cultist raw pre-Strength Sanity loss and Statue prevention still occur; generic Will/Strength encounter tests remain unchanged. Ambush victory recovers without taking/returning a physical Monster and without replacing its authored victory reward.
- JSON restoration at Will/Strength reroll, Horror/Health prevention and remaining victory branch preserves final dice, original source/context and single recovery. Wrong owner/stale/replay, forged context/descriptor/duplicate identity reject before new dice or mutations. Legitimate Item discard before the combat removes benefits; removal during a bound checkpoint follows an explicitly tested invalidation policy.
- Named search and Puzzle Box deck/discard/recycle acquire the one physical Sword with no on-gain resource change; unavailable named search keeps existing shuffle semantics. Unrelated action tests and Other World entry/continuation retain documented applicability boundaries. No blanket Asset admission to test stacking.
- Real two-peer room owner/stale/reconnect/JSON/resource synchronization and deck/cup privacy; browser shows held passive and actual combat/recovery, with no Sword action control. Preserve multiplayer Monster multiset and existing automatic handoff/repeated-target protection.

Full checks must include sequential pnpm lint/typecheck/test/build and serial default/Norman/Spell Playwright; dirty historical foundations remain outside the commit. This audit supplies a dependency map, not an approved runtime design or a claim that Sword is implemented.
