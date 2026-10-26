# Sword of Saint Jerome combat design

## Status and scope

Design checkpoint after dependency audit 29be821. This document settles the runtime contract; it does not implement or admit Sword. Artifacts remain 7/14, Mythos 28/51, Cthulhu 24/24. The current iteration delivers this specification, its execution/verification ledger and a concrete runtime plan. No gameplay task is reported complete. Runtime work must execute the RED/GREEN gates below before admission.

Verification exposed a necessary test prerequisite: MonsterDefeatReturn.test.ts assumed the randomly set-up Deep One remained in the cup. This iteration additionally fixes only that fixture. Explicit cup/board initial-target cases for both combat and Tome must RED before normalization, then GREEN. Before replacing the setup board, return all its normal tokens to the cup, extract the target once, and assert the original full board+cup multiset before and after the encounter. Preserve existing reconnect, foreign/stale intent, single shuffle and privacy checks. No gameplay code or supported content changes follow from this correction. Self-reviewed/self-approved scope amendment after the observed failure.

Self-reviewed and self-approved for the documentation checkpoint on 26 October 2026 under the user's delegated design authority. The runtime blueprint is the next iteration's starting point, not evidence of executable support.

## Sources and timing decision

The actual Sword front was viewed again: apps/web/public/cards/artifacts/sword_of_saint_jerome.webp, SHA256 978f59f97dbcc5aa0a330581e36d7ccc23d4786eb7222cec2cbf6705c0b9ae33. Its bonuses are +2 Will and +5 Strength during Combat Encounters; defeating a Monster during one recovers 1 Sanity. There is no action, cost, on-gain effect or round limit.

Local .superpowers/rally-search/reference.pdf matches the documented authoritative Reference Guide SHA256 a2110a94ff92be7f4d95e8334d9f48e6169f00fca06c074d6dbb30c006aacd42. Page 3 establishes simultaneous investigator/Monster Health loss. Page 4 establishes immediate investigator defeat, termination of the encounter and ineligibility of defeated investigators for effects. Page 11 establishes the highest skill bonus rule. Page 12's weapon FAQ permits other weapon effects independently of which weapon supplies the highest bonus. Page 4 was rendered and visually checked; pages 3, 11 and 12 were read from the PDF text, consistent with the existing source provenance.

**Derived implementation decision:** resolve both Health losses and immediate defeat before Sword recovery. A surviving holder recovers; an investigator defeated simultaneously with the Monster does not. Recovery cannot rescue zero Health or undo a Doom advance/defeated sheet. The Monster still returns physically if both are defeated. This is derived from the local rules, not a new FAQ ruling. A future conflicting authoritative component or erratum must be assessed explicitly.

Horror Sanity loss and its prevention finish before Strength. A Horror defeat never rolls Strength or triggers recovery. Strength success that fails to defeat the Monster never recovers. Partial prior Monster damage counts toward an actual board defeat. Recovery happens once per defeated Monster, capped by the investigator's printed maximum, before proceeding to a later encounter instruction or next target. Recovery remains available if another supported weapon supplies a higher bonus; its trigger is holding Sword, not choosing its bonus. Do not add broad weapon support in this slice.

## Approach

Considered: implement only board bonuses; add bonuses to every generic Will/Strength test; or integrate both combat paths with explicit private combat scope. Only the last implements both printed effects without changing ordinary encounter tests. Reuse calculateDicePool itemBonuses, StandardCombatInput, recoverResource, existing domain events, physical Artifact search and Puzzle Box gain. No new package, network command or generic trigger framework.

The engine remains pure TypeScript and authoritative. Hidden sources/checkpoints never enter public projection. Keep current unsupported Monster text, non-Cthulhu Cultist/awakening, Asset combat/aura and unrelated possession gates. No filtered random rewards and no standalone ID whitelist.

## Exact source contract

Add one exact typed effect, proposed shape `{ type: "combat_bonus_and_defeat_recovery", will: 2, strength: 5, sanityRecovery: 1 }`, to canonical content and GameContent. A small sword.ts module owns swordId, hasSwordDefinition(content), hasUniqueSword(state, player, content) and a serializable source identity derived from the exact definition and physical holder. Require a single definition, exactly that one effect and one physical copy across deck, discard, living/defeated holdings. Reject malformed, duplicated, unknown or missing descriptors. A living companion never lends this ability.

Before encounter combat expansion and on resumed commands, validate the exact holder/source, including a Sword newly acquired earlier in the same encounter. A legitimate earlier Item discard removes all subsequent Sword benefits. Once a combat checkpoint has snapshotted Sword contribution, removal, addition, substitution, definition alteration or a duplicate physical copy invalidates the pending combat before payment, RNG or mutation. This conservative restore policy is intentional: no supported flow transfers Sword within a combat. Preventing damage with Whiskey, Bandages or Statue remains legal and cannot invalidate Sword's unchanged identity.

## Board combat transition

1. Existing applicability guards validate held Sword only after complete support exists. Build willItemBonuses `[2]` and strengthItemBonuses `[5]` for the exact holder, otherwise no Sword entry. Do not put them in otherBonuses.
2. BoardCombatCheckpoint stores the Sword source snapshot (including explicit absence). boardCombatBinding includes that snapshot; validBoardCombat recomputes it and verifies input arrays still represent the original contribution. Keep existing investigator/roster/Monster/phase/loss binding.
3. Horror and Strength prevention follow existing checkpoints without rerolling completed tests. At Strength completion, apply Monster damage/physical return and investigator Health loss atomically. Existing invalid-return-shuffle failure rolls back both damage and recovery.
4. After damageInvestigator succeeds, recoverResource(currentSanity, maxSanity, 1) only if this combat defeated the Monster and the original Sword holder survives with the source still valid. Emit the established INVESTIGATOR_RECOVERED event with actual capped amount, consistently with existing recovery conventions. Clear combat checkpoint exactly once and retain encountered target ordering/handoff behavior.

## Named ambush transition

The expanded queue must retain an explicit private combat scope. Do not infer combat from `skill === will/strength`, from the original encounter card containing an ambush, or from the current queue containing an ambush_result: ordinary tests can precede/follow it.

Proposed private AmbushCombatCheckpoint on pendingLocationEncounter: schemaVersion 1, playerId, original cardId/deck, exact monsterId and verified statistics, source snapshot, stage (`will`, `horror`, `before_strength`, `strength`, `result`), and final completed test dice/successes when applicable. A generated test node carries an internal scope/stage discriminator associated with that checkpoint; printed parsing never accepts it as authored content. Expanded result binds to the same checkpoint. This structure is copied by the existing structured clone path, not exposed publicly.

At expansion verify namedAmbushStats and snapshot source. Only generated Will/Strength combat checks receive the corresponding Item bonus. Raw Cthulhu Cultist pre-Strength Sanity loss stays ordinary loss, not a Will test; Statue may prevent it under existing rules. Missing Horror means no Will roll. Existing Deep One/Star Spawn/Cultist exact profiles remain unchanged.

Every reroll and prevention continuation validates checkpoint/source/stage before spending a Clue or calling rollDie. On activeTest, verify original card/deck, expected combat skill/modifier/dicePool, final dice and success threshold against the generated node and current valid source. A stale or forged combat scope cannot turn a generic test into combat. Advance stage when consuming the matching node; completed Horror loss cannot repeat after restore.

At ambush_result, use final Strength successes for both ordinary Health loss and victory. Apply loss and immediate investigator defeat first. If the holder survives and victory is true, recover once, then consume/clear the combat scope before its authored victory branch. If defeated, terminate encounter normally without executing victory rewards or recovery. Keep NAMED_MONSTER_AMBUSH_RESOLVED values and named reward ordering; never create/return a physical Monster for an ambush. A later ambush creates a fresh scope. No persisted completed scope may recover twice on replay.

## Applicability and acquisition

After both paths pass their tests, supportedArtifact and supportsEncounterArtifacts admit only the exact descriptor/physical identity. Both physical gain paths accept Sword without on-gain mutation. Named unavailable search preserves shuffle behavior; Puzzle Box deck/recycle preserves all fourteen identities, never filtering to supported cards.

Treat verified unique Sword as irrelevant to non-combat Tome skill tests; validate its identity at entry and resume, with no bonus/recovery. Keep Spell and Other World independent applicability gates closed for Sword in this slice: completing combat does not prove those pathways' possession handling. This conservative product limitation is explicit, including a Sword gained during Other World continuation. The UI labels its combat passive accurately and adds no action button. Public resources/events synchronize normally; private scope, physical deck order and cup order remain hidden.

## Acceptance matrix for runtime work

- Canonical descriptor and physical duplicates: deck, discard, companion, same holder, defeated sheet; missing/multiple definitions; altered each literal; nonholder/defeated/eliminated holder.
- Board Will +2, Strength +5, improvement and condition thresholds, no-Horror profile, partial prior damage, surviving Monster, capped/uncapped recovery, two targets, simultaneous lethal Health, lethal Horror before Strength RNG, prevention accept/one-point/decline/JSON, invalid return-shuffle rollback.
- Deep One, Star Spawn and normal Cthulhu Cultist: scoped bonuses, missing Will, printed raw loss, victory/recovery plus original authored reward, nonvictory, lethal loss, ordinary Will/Strength before/after unaffected, sequential ambushes, no physical Monster mutations.
- Will/Strength Clue rerolls: owner-only, stale decision, JSON resume, exact pool/final successes, source mutation before both reroll and decline rejected before payment/RNG. Legitimate pre-combat Item discard succeeds without benefits; pending removal/addition rejects.
- Named search/Puzzle Box deck and discard/recycle conservation and no on-gain recovery; unavailable search shuffle; Tome generic test unchanged; independent Spell/Other World gates remain explicit.
- Real two-peer room: recovery sync, foreign/stale decisions, reconnect/JSON once-only completion, private source/cup/deck secrecy. Browser: passive label, actual combat outcome, no Sword action control. Sequential default/Norman/Spell plus new Sword config.

Runtime admission requires the entire matrix, one clean-context final review and sequential root checks. A planning checkpoint or passing existing tests cannot substitute for RED/GREEN proof of these behaviors.
