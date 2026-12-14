import type { ActiveTest, GameEvent, PendingDecision } from "@eldritch/protocol";
import { countActiveTestSuccesses } from "./active-test-roll.js";
import { consumeCluePayment, quoteCluePayment } from "./clue-payment.js";
import { failure, success } from "./command-result.js";
import type { EngineContext } from "./engine-context.js";
import type { CommandResult, EnginePlayer, GameContent, GameState } from "./index.js";
import { normanAcquireInteractionUnsupported, spendNormanTestReroll } from "./norman-clue-substitution.js";
import { otherWorldTrishPresent } from "./other-world-trish.js";
import { silverKeyId } from "./silver-key.js";
import { canUseAssetTestReroll, canUseAssetDieIncrement, keyWorldTrishSupported, canUseKeyWorldReroll, createTestRerollDecision } from "./test-reroll-decision.js";

type ResumeMythos = (state: GameState, content: GameContent, context: EngineContext) => CommandResult;
type FinishTest<T = CommandResult> = (state: GameState, test: ActiveTest, content: GameContent, context: EngineContext) => T;

interface RerollHandlers {
  peerPresent(state: GameState, playerId: string): boolean;
  patrolling: ResumeMythos;
  arrests: ResumeMythos;
  buyingInformation(previous: GameState, next: GameState, events: GameEvent[], content: GameContent, context: EngineContext): CommandResult;
  encounter(state: GameState, content: GameContent, context: EngineContext, events: GameEvent[]): CommandResult;
  spell: FinishTest;
  rest: FinishTest;
  skill: FinishTest<GameEvent[]>;
}

/** Apply payment and dice only on the working copy, after any peer consent. */
function applyDieChoice(
  next: GameState, actor: EnginePlayer, activeTest: ActiveTest, selectedDie: string,
  content: GameContent, context: EngineContext, events: GameEvent[],
): CommandResult | undefined {
  const actorPlayerId = actor.id;
  const trishClue = selectedDie.startsWith("trish-clue:");
  const trishKey = selectedDie.startsWith("trish-key:");
  const trishNorman = selectedDie.startsWith("trish-norman:");
  const trishPair = trishClue || trishKey || trishNorman ? selectedDie.split(":").slice(1).map(Number) : undefined;
  if (trishPair && (!keyWorldTrishSupported(next, actorPlayerId) && !next.pendingLocationEncounter?.trishWorldCheckpointRequired || next.pendingLocationEncounter?.deck !== "other_world"
    || !otherWorldTrishPresent(next, actorPlayerId) || trishPair.length !== 2 || !Number.isInteger(trishPair[0]) || !Number.isInteger(trishPair[1])
    || trishPair[0]! < 0 || trishPair[1]! < 0 || trishPair[1] === trishPair[0] || trishPair[1]! >= activeTest.dice.length || trishPair[0]! >= activeTest.dice.length)) return failure("INVALID_DECISION_SELECTION", "The Trish reroll is unavailable.");
  const keyReroll = selectedDie.startsWith("silver-key-reroll:");
  const keyPayment = selectedDie.startsWith("silver-key-discount:");
  const normanPayment = selectedDie.startsWith("norman-sanity:");
  const increment = selectedDie.startsWith("asset-increment:");
  const assetChoice = increment || selectedDie.startsWith("asset-reroll:") ? selectedDie.split(":") : undefined;
  const dieIndex = trishPair ? trishPair[0]! : Number(assetChoice ? assetChoice[2] : selectedDie.slice(keyReroll ? "silver-key-reroll:".length : keyPayment ? "silver-key-discount:".length : normanPayment ? "norman-sanity:".length : "die-".length));
  if (!Number.isInteger(dieIndex) || dieIndex < 0 || dieIndex >= activeTest.dice.length) return failure("INVALID_DECISION_SELECTION", "That test die is unavailable.");
  if (keyReroll) {
    if (!canUseKeyWorldReroll(next, actorPlayerId, content, activeTest)) return failure("INVALID_DECISION_SELECTION", "The Silver Key reroll is unavailable.");
    activeTest.silverKeyRerollUsed = true;
  } else if (keyPayment || trishKey) {
    const payment = (activeTest.continuation === "acquire_assets" || activeTest.continuation === "spell_cast" || activeTest.continuation === "artifact_action" || activeTest.continuation === "rest_asset" || activeTest.continuation === "mythos_buying_information" || activeTest.continuation === "mythos_arrests" || activeTest.continuation === "mythos_patrolling" || activeTest.continuation === "condition_action" || activeTest.continuation === "location_encounter") && quoteCluePayment(next, actorPlayerId, 1, "silver-key", content);
    if (!payment || !consumeCluePayment(next, payment, content)) return failure("CLUE_CONTENT_MISSING", "The Silver Key reroll payment is unavailable.");
    events.push({ type: "ARTIFACT_CLUE_DISCOUNT_USED", playerId: actorPlayerId, artifactId: silverKeyId, nominalClues: 1, cluesSpent: 0 });
  } else if (normanPayment || trishNorman) {
    if (!spendNormanTestReroll(next, actorPlayerId)) return failure("INVALID_DECISION_SELECTION", "Norman's Sanity payment is unavailable.");
    events.push({ type: "SANITY_SPENT_FOR_REROLL", testId: activeTest.id, playerId: actorPlayerId, dieIndex, amount: 1 });
  } else if (increment && assetChoice) {
    const assetId = assetChoice[1]!;
    const die = activeTest.dice[dieIndex]!;
    if (!canUseAssetDieIncrement(next, actor, assetId, content) || die < 1 || die >= 6) return failure("INVALID_DECISION_SELECTION", "That die-result modifier is unavailable.");
    next.usedAssetDieModifierIds = [...(next.usedAssetDieModifierIds ?? []), assetId];
    activeTest.dice[dieIndex] = die + 1;
  } else if (assetChoice) {
    const assetId = assetChoice[1]!;
    if (!canUseAssetTestReroll(next, actor, activeTest.skill, assetId, content, activeTest.usedRerollAssetIds)) return failure("INVALID_DECISION_SELECTION", "That Asset reroll is unavailable for this test.");
    activeTest.usedRerollAssetIds = [...(activeTest.usedRerollAssetIds ?? []), assetId];
    if (content.assets.find(asset => asset.id === assetId)?.engineEffects.some(effect => effect.type === "round_test_reroll")) next.usedAssetRerollIds = [...(next.usedAssetRerollIds ?? []), assetId];
  } else {
    if (actor.clues < 1) return failure("CLUE_REQUIRED", "A Clue is required to reroll a test die.");
    const hasPhysicalClues = content.clues !== undefined || Object.keys(next.privateState.tokenPoolById).some(key =>
      key === "clues" || key === "clue_discard" || key.startsWith("held_clues:") || key.startsWith("board_clue:") || key.startsWith("defeated_clues:"));
    if (hasPhysicalClues) {
      const payment = quoteCluePayment(next, actorPlayerId, 1, "clues", content);
      if (!payment || !consumeCluePayment(next, payment, content)) return failure("CLUE_CONTENT_MISSING", "The physical Clue for this reroll is unavailable or inconsistent.");
    } else {
      // Genuine custom legacy state: neither a catalog nor physical Clue zones.
      actor.clues -= 1;
    }
    events.push({ type: "CLUE_SPENT_FOR_REROLL", testId: activeTest.id, playerId: actorPlayerId, dieIndex });
  }
  if (!increment) activeTest.dice[dieIndex] = context.rollDie();
  activeTest.successes = countActiveTestSuccesses(activeTest, actor, content);
  events.push(
    increment
      ? { type: "TEST_DIE_MODIFIED", testId: activeTest.id, playerId: actorPlayerId, assetId: assetChoice![1]!, dieIndex, result: activeTest.dice[dieIndex]!, successes: activeTest.successes }
      : { type: "TEST_DIE_REROLLED", testId: activeTest.id, playerId: actorPlayerId, dieIndex, result: activeTest.dice[dieIndex]!, successes: activeTest.successes },
  );
  if (trishPair) {
    activeTest.dice[trishPair[1]!] = context.rollDie();
    activeTest.successes = countActiveTestSuccesses(activeTest, actor, content);
    events.push({ type: "TEST_DIE_REROLLED", testId: activeTest.id, playerId: actorPlayerId, dieIndex: trishPair[1]!, result: activeTest.dice[trishPair[1]!]!, successes: activeTest.successes });
  }
}

/** The dispatcher validates the test owner and source before entering this continuation. */
export function resolveTestReroll(
  state: GameState, next: GameState, actor: EnginePlayer, decision: PendingDecision,
  selections: readonly string[], content: GameContent, context: EngineContext, handlers: RerollHandlers,
): CommandResult {
  const actorPlayerId = actor.id;
  const choice = selections[0];
  const peer = next.pendingLocationEncounter?.trishPeer;
  if (peer && choice && (choice.startsWith("trish-clue:") || choice.startsWith("trish-key:") || choice.startsWith("trish-norman:")) && peer.approved !== choice) {
    if (peer.requested || !handlers.peerPresent(next, actorPlayerId)) return failure("INVALID_DECISION_SELECTION", "The Trish consent is unavailable.");
    peer.approved = undefined;
    peer.requested = choice;
    const [, first, second] = choice.split(":");
    const payment = choice.startsWith("trish-key:") ? "Silver Key discount" : choice.startsWith("trish-norman:") ? "1 Sanity" : "1 Clue";
    next.pendingDecision = { id: context.createId(), kind: "encounter_choice", playerId: peer.peerId, visibility: "owner", prompt: "Choose whether to allow Trish's ability.", optionIds: ["allow", "decline"], optionLabels: { allow: `Allow ${payment}: reroll dice ${Number(first) + 1} and ${Number(second) + 1}`, decline: "Decline: reroll the first die only" }, minSelections: 1, maxSelections: 1, continuation: "trish_peer_consent" };
    return success(next, [{ type: "DECISION_RESOLVED", decisionId: decision.id, playerId: actorPlayerId, selectedOptionIds: [...selections] }]);
  }
  if (peer?.approved && choice !== peer.approved) return failure("INVALID_DECISION_SELECTION", "Continue the agreed Clue reroll.");
  if (peer) peer.approved = undefined;
  const events: GameEvent[] = [{
    type: "DECISION_RESOLVED",
    decisionId: decision.id,
    playerId: actorPlayerId,
    selectedOptionIds: [...selections],
  }];
  next.pendingDecision = undefined;
  const activeTest = next.activeTest!;
  // A genuine pre-feature pending acquisition has no usage capability yet.
  // Initialize it only on the accepted cloned continuation, before options
  // are regenerated; never publish new payment choices without their ledger.
  if (activeTest.continuation === "acquire_assets" && actor.investigatorId === "norman_withers") {
    if (normanAcquireInteractionUnsupported(next, actorPlayerId)) return failure("ENCOUNTER_UNSUPPORTED", "Trish's applicable Clue reroll interaction is not executable yet.");
    next.privateState.investigatorAbilityUsageVersion = 1;
    next.privateState.investigatorAbilityUsage ??= { schemaVersion: 1, normanClueSubstitutions: [] };
  }
  const selectedDie = selections[0];
  if (selectedDie) {
    const invalid = applyDieChoice(next, actor, activeTest, selectedDie, content, context, events);
    if (invalid) return invalid;
    if (createTestRerollDecision(next, activeTest, content, context)) return success(next, events);
  }
  if (activeTest.continuation === "mythos_patrolling") {
    const result = handlers.patrolling(next, content, context);
    return result.ok ? { ...result, events: [...events, ...result.events] } : result;
  }
  else if (activeTest.continuation === "mythos_arrests") {
    const result = handlers.arrests(next, content, context);
    return result.ok ? { ...result, events: [...events, ...result.events] } : result;
  }
  else if (activeTest.continuation === "mythos_buying_information") {
    return handlers.buyingInformation(state, next, events, content, context);
  }
  else if (activeTest.continuation === "location_encounter") {
    const pending = next.pendingLocationEncounter;
    const instruction = pending?.queue[0];
    if (!pending || pending.playerId !== actorPlayerId || instruction?.kind !== "test" || activeTest.sourceEncounterCardId !== pending.cardId || activeTest.sourceEncounterDeck !== pending.deck) {
      return failure("ENCOUNTER_CONTENT_MISSING", "The active encounter test is missing its continuation.");
    }
    pending.dice = [...activeTest.dice];
    pending.successes = activeTest.successes;
    if (instruction.combatStage && pending.ambushCombat) pending.ambushCombat.stage = instruction.combatStage === "will" ? "horror" : "result";
    pending.queue.splice(0, 1, activeTest.successes ? instruction.pass : instruction.fail);
    next.activeTest = undefined;
    return handlers.encounter(next, content, context, [...events, { type: "TEST_RESOLVED", testId: activeTest.id, playerId: actorPlayerId, successes: activeTest.successes, continuation: "location_encounter" }]);
  } else if (activeTest.continuation === "spell_cast") {
    const result = handlers.spell(next, activeTest, content, context);
    return result.ok ? { ...result, events: [...events, ...result.events] } : result;
  } else if (activeTest.continuation === "rest_asset") {
    const finished = handlers.rest(next, activeTest, content, context);
    if (!finished.ok) return finished;
    finished.state.stateVersion = state.stateVersion;
    return success(finished.state, [...events, ...finished.events]);
  } else events.push(...handlers.skill(next, activeTest, content, context));
  return success(next, events);
}
