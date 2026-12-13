# Lightning Gun: complete card dependencies

Audit against a7609f1 plus historical already-applied workspace prerequisites. Documentation only: Lightning Gun remains unsupported. Artifacts 8/14, Mythos 28/51, Cthulhu 24/24; Heart of Corruption and readiness remain unchanged. Do not filter random Artifact draws to admitted IDs.

## Printed source

Author visually inspected apps/web/public/cards/artifacts/lightning_gun.webp, SHA256 611498EAC677893C20C8223E9CFCA9609BDE0C6CB7F243C9B078A511436CAF6E. Item, Weapon, Magical. The front agrees with packages/content/src/artifacts.ts: +6 Strength during Combat Encounters; action causes the holder and each Monster on the holder's space to lose 1 Health. No Lore test, payment, optional Monster selection or once-round passive is printed. The catalog transcription is not an executable descriptor.

## Combat and admission map

| Boundary | Current implementation | Complete-card dependency |
| --- | --- | --- |
| combat.ts / skill-tests.ts | Highest Item bonus channel already exists | Supply +6 Strength only during combat; preserve other bonuses, improvement, condition thresholds and missing-check semantics. No Will bonus or generic Strength aura. |
| index.ts resolveCombatEncounter / boardCombatBinding / validBoardCombat | Item arrays and private source checks are explicitly Sword-based | Integrate both weapons using highest Item contribution. Bind Lightning presence/absence, exact descriptor and physical identity across Horror/Strength prevention and restore. Preserve Sword's independent combat recovery. |
| named ambush expansion / test / validAmbushSource / validAmbushResume / ambush_result | Verified Deep One, Star Spawn and normal Cthulhu Cultist retain a private combat scope whose source is swordSource; sealAmbushResult binds suspended results | Extend the actual bound scope and reroll validation, not only board dice. Ordinary encounter Will/Strength tests remain unchanged; ambushes never mutate physical board/cup Monsters. |
| supportedArtifact callers | validateNamedArtifactGain; Puzzle Box held and prospective reward checks; validateTomeAction; validateArtifactTestAssets; Ruby ability | Admit only after both abilities execute. Acquisition uses existing named search/deck/discard/recycle; no printed on-gain effect. Unique catalog and physical source required, not an ID-only whitelist. |
| supportsEncounterArtifacts / Spell / Other World applicability | Explicit separate possession gates, including current Sword exclusions for Spell and Other World | Audit each independently. Completing combat/action does not prove Spell/Other World applicability or authorize broad possession admission. Preserve unsupported content boundaries. |

Sword source is not a general weapon registry: sword.ts, index.ts board binding/input comparisons and the generated ambush scope must change together in a future complete design. Test +5 Sword with +6 Gun as highest Item bonus while retaining Sword recovery when the holder survives an actual combat defeat. The Gun action is outside a Combat Encounter, so Monster defeats caused by it must not trigger Sword recovery.

## Action and ordinary loss

packages/protocol/src/index.ts restricts USE_ARTIFACT_ACTION to four Tomes. index.ts routes it through validateTomeAction and beginSkillTest(Lore), then optional Sanity payment and a selected target for T'tka Halot. app.vue renders the same four action sources. None implements Lightning Gun. Reuse action accounting and authoritative command routing, but do not route Gun through a Lore test/payment/selection.

artifactTargets filters out Monsters with specialEffect or Ancient One toughness. That is a conservative legality filter for an optional selected-target Tome. It cannot be used to implement "each Monster" by silently omitting some Monsters. A future design must preflight the complete space snapshot: exact instance IDs/definitions/damage/location, physical ownership and every applicable Health-loss/defeat rule. Unsupported targets must reject the entire action before mutation or establish an explicit supported handler; partial damage is not acceptable. Zero Monsters still leaves the printed holder loss.

damageInvestigator implements clamped loss, immediate defeat/Doom/pendingDefeat and game-ending consequences; it does not itself open Item prevention. encounterDamagePreventions, mythosPreventionSources, offerMythosPrevention, boundMythosPrevention and consumePrevention already support live same-space living-holder prevention and private owner choices. MythosLossCheckpoint is a useful existing single-effect shape, but its cardId/continuation routes are caller-specific. Gun needs a live action continuation binding original action source, actor/location/targets and prevention decision, not a forged Mythos card or a dormant generic primitive.

Holder loses Health ordinarily: do not require more than 1 Health as though paying a spend cost, and do not let Bandages cancel Monster damage or action use. Revalidate the exact offered physical prevention source even when declining; same-space colleagues choose privately for themselves. JSON restore, stale/wrong-owner replies and legitimate Bandages consumption must retain exactly-once action and loss semantics. Preserve existing Spell loss-reaction guards and audit possession prevention before admission.

## Monster damage, timing and physical return

T'tka's artifact_target branch adds 3 damage, computes toughness using living investigators (!defeated && !eliminated), removes defeated instances, refreshes monsterLocationIds, calls returnDefeatedMonster and emits MONSTER_DEFEATED. Board combat has the other existing returnDefeatedMonster call. monster-defeat-return.ts handles normal cup shuffle with multiset validation, set-aside return and Epic removal without cup insertion. These are reusable physical disposition rules, not complete all-target action orchestration.

Gun requires 1 damage per bound Monster, preserving existing damage and nondefeated instances. Return every defeated physical token once; preserve unaffected cup/board/set-aside copies and private order. Any invalid return shuffle must roll back the entire command, including holder loss, prevention consumption and action accounting. Sword recovery and combat handoff are not generic Monster-defeat effects.

**User-approved project ruling (26 October 2026):** the action's holder and all Monsters on the original space lose Health simultaneously. All Monster losses still resolve if the holder loses their last Health and is defeated. The user confirmed this specific alternative in the originating automation chat after the rules-source review. This is an explicit project ruling, not a claimed official FAQ clarification. Holder prevention remains ordinary-loss prevention; it does not cancel Monster damage. Runtime support has not yet been implemented or admitted.

**Still required before runtime design:** settle game-end/defeat handoff and scaling Epic toughness consistently with the approved simultaneous-loss ruling. Read each relevant printed scaling expression; the Reference Guide's player-count symbol means number of players and must not automatically become a living-investigator count. The existing Sword timing decision concerns Combat Encounters, not this component action. Do not let pendingDefeat abort the approved all-target loss. Separately inspect each reachable special Monster's text for damage/defeat interactions; the presence of unrelated combat text is not proof that its action interaction is implemented.

## Next complete implementation design

Next step is a full Lightning Gun spec/plan, beginning with the local timing/Monster applicability decisions above. Do not repeat this audit or add +6 alone. Acceptance must cover:

- Exact strict descriptor and unique physical card across all piles/holdings; owner/phase/action/source/Detained/delayed checks, per-round component accounting and trade/reset behavior; no Lore test or Sanity payment.
- Board and named ambush +6 via highest Item channel, ordinary tests unchanged, Sword stacking/recovery, Horror-before-Strength and Cultist ordinary loss. Bind source at every suspended stage before reroll payment/RNG.
- No/one/multiple Monsters, prior damage, survivor and defeated targets, normal/set-aside/Epic disposition, conservative unsupported-all-target rejection, source-backed lethal holder/scaling/game-end timing; no combat recovery from action defeats.
- Own and colleague Bandages acceptance/decline/private owner/JSON resume, Health=1, stale replay, tampered target/source/prevention/descriptor and malformed shuffle: reject atomically before new payment/RNG and never repeat loss/action/return.
- Named search/Puzzle Box acquisition through existing conserved routes; independent Spell/Other World gates; multiplayer public resources/Monster synchronization with private source/order hidden; UI action sends intent and shows actual authoritative result.

No new package or raw loss/dice primitive is demonstrated necessary. Existing helpers cover arithmetic, Item stacking, prevention sources and physical return; the missing work is complete caller integration and durable action timing.
