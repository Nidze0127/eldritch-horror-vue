import type { ActiveTest, GameEvent, PendingDecision } from "@eldritch/protocol";
import type { SkillTestRequest } from "./active-test-roll.js";
import type { EngineContext } from "./engine-context.js";
import type { CommandResult, EnginePlayer, GameContent, GameState } from "./index.js";
import { failure, success } from "./command-result.js";
import { conditionPoolKey } from "./condition-inventory.js";
import { publicConditionId } from "./conditions.js";
import { recycleEncounterAssets } from "./encounter-item-rewards.js";
import { normanAcquireInteractionUnsupported } from "./norman-clue-substitution.js";
import { refillAssetReserve } from "./reserve.js";
import { recoverResource } from "./resources.js";
import { silverKeyStateBinding } from "./silver-key.js";
import { keyAcquireDicePool, keyAcquireSourcePresent, keyAcquireTrishUnsupported } from "./silver-key-acquire.js";
import { charterId, charterOptions, charterResumeValid, finishCharter } from "./charter-gain.js";
import { wirelessId, exactWireless, wirelessOptions, wirelessResumeValid, finishWireless } from "./wireless-gain.js";
import { deliveryId, exactDelivery, deliveryResumeValid, finishDelivery } from "./delivery-gain.js";
import { sanctuaryId, purchaseSupplyValid, sanctuaryResumeValid, advanceSanctuaryPurchase, finishSanctuaryChoice } from "./sanctuary-gain.js";

interface AcquisitionDependencies {
  beginSkillTest(state: GameState, actor: EnginePlayer, request: SkillTestRequest, content: GameContent, context: EngineContext): GameEvent[];
  completeAction(state: GameState, actorIndex: number, action: "acquire_assets", events: GameEvent[]): void;
}

export function createAcquisitionAction({ beginSkillTest, completeAction }: AcquisitionDependencies) {
  function continuePurchase(
    next: GameState, actorIndex: number, content: GameContent, context: EngineContext | undefined, events: GameEvent[],
  ): CommandResult {
    const error = advanceSanctuaryPurchase(next, content, context, events);
    if (error) return failure("ASSET_CONTENT_MISSING", error);
    if (!next.privateState.purchaseGain) completeAction(next, actorIndex, "acquire_assets", events);
    return success(next, events);
  }

  function start(state: GameState, next: GameState, actorIndex: number, content: GameContent, context?: EngineContext): CommandResult {
    const actor = next.players[actorIndex]!;
    const actorPlayerId = actor.id;
    if (state.performedActions.includes("acquire_assets")) return failure("ACTION_ALREADY_PERFORMED", "Acquire Assets can be performed only once per round.");
    if (!actor.locationId || content.map.locationTypes[actor.locationId] !== "city") return failure("CITY_REQUIRED", "Acquire Assets requires a City space.");
    if (state.monsterLocationIds.includes(actor.locationId)) return failure("ASSET_ACTION_BLOCKED_BY_MONSTER", "An investigator cannot acquire Assets on a space containing a Monster.");
    if (!actor.investigatorId) return failure("INVESTIGATOR_REQUIRED", "The player has no investigator.");
    const investigator = content.investigators[actor.investigatorId];
    if (!investigator) return failure("INVESTIGATOR_CONTENT_MISSING", "The selected investigator has no setup data.");
    if (!context) return failure("RANDOM_INPUT_REQUIRED", "Acquire Assets requires deterministic dice and ID input.");
    if (keyAcquireSourcePresent(next, content)) {
      if (!silverKeyStateBinding(next, content)) return failure("CLUE_CONTENT_MISSING", "Invalid Silver Key source or round usage.");
      if (keyAcquireTrishUnsupported(next, actorPlayerId, keyAcquireDicePool(next, actorPlayerId, content), content)) return failure("ENCOUNTER_UNSUPPORTED", "Trish's applicable Clue reroll interaction is not executable yet.");
    }
    if (normanAcquireInteractionUnsupported(next, actorPlayerId)) return failure("ENCOUNTER_UNSUPPORTED", "Trish's applicable Clue reroll interaction is not executable yet.");
    if (actor.investigatorId === "norman_withers") {
      next.privateState.investigatorAbilityUsageVersion = 1;
      next.privateState.investigatorAbilityUsage ??= { schemaVersion: 1, normanClueSubstitutions: [] };
    }
    return success(next, beginSkillTest(next, actor, {
      skill: "influence",
      modifier: 0,
      continuation: "acquire_assets",
    }, content, context));
  }

  function finishTest(state: GameState, test: ActiveTest, content: GameContent, context: EngineContext): GameEvent[] {
    state.activeTest = undefined;
    const player = state.players.find(candidate => candidate.id === test.playerId);
    const hasDebt = player?.conditionIds?.some(id => content.conditions?.find(card => card.id === id)?.kind === "debt") ?? false;
    const bankLoanAvailable = !hasDebt && (state.privateState.tokenPoolById[conditionPoolKey("debt")]?.length ?? 0) > 0;
    if (!state.reserveAssetIds.length && !bankLoanAvailable) {
      const events: GameEvent[] = [{ type: "TEST_RESOLVED", testId: test.id, playerId: test.playerId,
        successes: test.successes, continuation: test.continuation }];
      completeAction(state, state.players.findIndex(player => player.id === test.playerId), "acquire_assets", events);
      return events;
    }
    state.pendingDecision = {
      id: context.createId(),
      kind: "select_acquired_cards",
      playerId: test.playerId,
      visibility: "owner",
      prompt: `Choose Assets with a total value of ${test.successes} or less.${bankLoanAvailable ? " You may take a Bank Loan (gain Debt) for 2 extra successes." : ""}`,
      optionIds: [...state.reserveAssetIds, ...(bankLoanAvailable ? ["bank-loan"] : [])],
      minSelections: 0,
      maxSelections: state.reserveAssetIds.length + (bankLoanAvailable ? 1 : 0),
      selectionBudget: test.successes,
      continuation: "acquire_assets_purchase",
    };
    return [{
      type: "TEST_RESOLVED",
      testId: test.id,
      playerId: test.playerId,
      successes: test.successes,
      continuation: test.continuation,
    }];
  }

  function resolveDecision(
    next: GameState, actorIndex: number, decision: PendingDecision, selections: readonly string[],
    content: GameContent, context?: EngineContext,
  ): CommandResult | undefined {
    const actor = next.players[actorIndex]!;
    const actorPlayerId = actor.id;
    if (decision.continuation === "charter_move") {
      if (!charterResumeValid(next,content)) return failure("ASSET_CONTENT_MISSING", "Charter Flight is no longer bound to its paid source and position.");
      if (selections.length && !context) return failure("RANDOM_INPUT_REQUIRED", "Charter Flight requires a deterministic decision ID.");
      const events: GameEvent[] = [{type:"DECISION_RESOLVED",decisionId:decision.id,playerId:actorPlayerId,selectedOptionIds:[...selections]}];
      if (!finishCharter(next,content,selections,context,events)) return success(next,events);
      if (!next.privateState.deckOrderById.assets!.length && (!context || !recycleEncounterAssets(next,context))) return failure("RANDOM_INPUT_REQUIRED", "Charter Flight recycling requires valid shuffle input.");
      return continuePurchase(next, actorIndex, content, context, events);
    }
    if (decision.continuation === "wireless_recipient" || decision.continuation === "wireless_amount") {
      if (!wirelessResumeValid(next, content)) return failure("ASSET_CONTENT_MISSING", "Wireless Report is no longer bound to its paid source, recipient and Clues.");
      if (decision.continuation === "wireless_recipient" && selections.length && !context) return failure("RANDOM_INPUT_REQUIRED", "Wireless Report requires a deterministic decision ID.");
      const events: GameEvent[] = [{type:"DECISION_RESOLVED",decisionId:decision.id,playerId:actorPlayerId,selectedOptionIds:[...selections]}];
      if (!finishWireless(next, selections, context, events)) return success(next, events);
      if (!next.privateState.deckOrderById.assets!.length && (!context || !recycleEncounterAssets(next, context))) return failure("RANDOM_INPUT_REQUIRED", "Wireless Report recycling requires valid shuffle input.");
      return continuePurchase(next, actorIndex, content, context, events);
    }
    if (decision.continuation === "delivery_recipient" || decision.continuation === "delivery_items") {
      if (!deliveryResumeValid(next, content)) return failure("ASSET_CONTENT_MISSING", "Delivery Service is no longer bound to its paid source, recipient and Items.");
      if (decision.continuation === "delivery_recipient" && selections.length && !context) return failure("RANDOM_INPUT_REQUIRED", "Delivery requires a deterministic decision ID.");
      const events: GameEvent[] = [{type:"DECISION_RESOLVED",decisionId:decision.id,playerId:actorPlayerId,selectedOptionIds:[...selections]}];
      if (!finishDelivery(next, selections, context, events)) return success(next, events);
      if (!next.privateState.deckOrderById.assets!.length && (!context || !recycleEncounterAssets(next, context))) return failure("RANDOM_INPUT_REQUIRED", "Delivery recycling requires valid shuffle input.");
      return continuePurchase(next, actorIndex, content, context, events);
    }
    if (decision.continuation === "sanctuary_condition") {
      if (!sanctuaryResumeValid(next, content)) return failure("ASSET_CONTENT_MISSING", "Sanctuary is no longer bound to its paid purchase and Conditions.");
      const events: GameEvent[] = [{ type: "DECISION_RESOLVED", decisionId: decision.id, playerId: actorPlayerId, selectedOptionIds: [...selections] }];
      finishSanctuaryChoice(next, content, selections[0], events);
      if (!next.privateState.deckOrderById.assets!.length && (!context || !recycleEncounterAssets(next, context))) return failure("RANDOM_INPUT_REQUIRED", "Sanctuary recycling requires valid shuffle input.");
      return continuePurchase(next, actorIndex, content, context, events);
    }
    if (decision.continuation === "acquire_assets_purchase") {
      const takesLoan = selections.includes("bank-loan");
      const assetSelections = selections.filter(id => id !== "bank-loan");
      if (assetSelections.includes("asset_agency_quarantine")) return failure("ASSET_CONTENT_MISSING", "Agency Quarantine acquisition is unsupported until its printed Monster damage ability is implemented.");
      const gainsCharter = assetSelections.includes(charterId);
      if (gainsCharter && !charterOptions(next, content, actorPlayerId)) return failure("ASSET_CONTENT_MISSING", "Charter Flight printed source or location is inconsistent.");
      const gainsWireless = assetSelections.includes(wirelessId);
      if (gainsWireless && (!exactWireless(content) || !wirelessOptions(next, content, actorPlayerId))) return failure("ASSET_CONTENT_MISSING", "Wireless Report printed source or physical Clues are inconsistent.");
      const gainsDelivery = assetSelections.includes(deliveryId);
      const gainsSanctuary = assetSelections.includes(sanctuaryId);
      if (gainsDelivery && !exactDelivery(content)) return failure("ASSET_CONTENT_MISSING", "Delivery Service printed source is inconsistent.");
      if ((gainsSanctuary || gainsDelivery || gainsWireless || gainsCharter) && (next.phase !== "action" || next.activePlayerId !== actorPlayerId || next.actionsRemaining < 1 || next.privateState.purchaseGain || assetSelections.some(id => !next.reserveAssetIds.includes(id)) || !purchaseSupplyValid(next, content, []))) return failure("ASSET_CONTENT_MISSING", "Sanctuary purchase supply is inconsistent.");
      const gainsRitual = assetSelections.some(id => content.assets.find(card => card.id === id)?.engineEffects.some(effect => effect.type === "on_gain_retreat_doom_and_discard"));
      if (gainsRitual && (next.awakened || !next.ancientOneId || !Number.isInteger(next.doom) || next.doom! < 1 || next.doom! > 20)) {
        return failure("ASSET_CONTENT_MISSING", "Ritual acquisition requires an unawakened Ancient One and valid Doom track.");
      }
      const totalValue = selections.reduce((total, assetId) =>
        total + (assetId === "bank-loan" ? 0 : content.assets.find(({ id }) => id === assetId)?.value ?? Number.POSITIVE_INFINITY), 0);
      if (totalValue > (decision.selectionBudget ?? 0) + (takesLoan ? 2 : 0)) {
        return failure("ASSET_PURCHASE_OVER_BUDGET", "The selected Assets cost more than the Influence test successes.");
      }
      if (takesLoan && !context) return failure("RANDOM_INPUT_REQUIRED", "Taking a Bank Loan requires a deterministic Condition draw.");
      const events: GameEvent[] = [{
        type: "DECISION_RESOLVED", decisionId: decision.id, playerId: actorPlayerId, selectedOptionIds: [...selections],
      }];
      if (takesLoan) {
        const pool = next.privateState.tokenPoolById[conditionPoolKey("debt")];
        if (!pool?.length || actor.conditionIds?.some(id => content.conditions?.find(card => card.id === id)?.kind === "debt")) {
          return failure("CONDITION_UNAVAILABLE", "A Bank Loan cannot be taken while holding Debt or without a Debt card.");
        }
        const { token, remaining } = context!.drawToken(pool);
        next.privateState.tokenPoolById[conditionPoolKey("debt")] = remaining;
        actor.conditionIds = [...(actor.conditionIds ?? []), token];
        events.push({ type: "CONDITION_GAINED", playerId: actorPlayerId, conditionId: publicConditionId(token) });
      }
      if (assetSelections.length === 0) {
        if (!next.reserveAssetIds.length) {
          next.pendingDecision = undefined;
          completeAction(next, actorIndex, "acquire_assets", events);
          return success(next, events);
        }
        if (!context) return failure("RANDOM_INPUT_REQUIRED", "Continuing the Acquire Assets action requires deterministic ID input.");
        next.pendingDecision = {
          id: context.createId(),
          kind: "discard_reserve_card",
          playerId: actorPlayerId,
          visibility: "owner",
          prompt: "You bought nothing. You may discard one Asset from the Reserve.",
          optionIds: [...next.reserveAssetIds],
          minSelections: 0,
          maxSelections: 1,
          continuation: "acquire_assets_discard",
        };
        return success(next, events);
      }
      next.pendingDecision = undefined;
      next.reserveAssetIds = next.reserveAssetIds.filter((assetId) => !assetSelections.includes(assetId));
      if (!refillAssetReserve(next, context)) return failure("RANDOM_INPUT_REQUIRED", "Reserve refill requires valid Asset shuffle input.");
      if (gainsSanctuary || gainsDelivery || gainsWireless || gainsCharter) {
        next.privateState.purchaseGain = { playerId: actorPlayerId, turnNumber: next.turnNumber, actionsRemaining: next.actionsRemaining, remainingAssetIds: [...assetSelections] };
        return continuePurchase(next, actorIndex, content, context, events);
      }
      for (const assetId of assetSelections) {
        events.push({ type: "ASSET_GAINED", playerId: actorPlayerId, assetId, source: "reserve" });
        const asset = content.assets.find(({ id }) => id === assetId);
        if (asset?.engineEffects.some(({ type }) => type === "on_gain_retreat_doom_and_discard")) {
          if (next.doom! < 20) { next.doom = next.doom! + 1; events.push({ type: "DOOM_RETREATED", amount: 1, doom: next.doom }); }
          next.assetDiscardIds.push(assetId);
          events.push({ type: "ASSET_DISCARDED", playerId: actorPlayerId, assetId, reason: "on_gain_effect" });
          if (next.privateState.deckOrderById.assets?.length === 0
            && (!context || !recycleEncounterAssets(next, context))) return failure("RANDOM_INPUT_REQUIRED", "Ritual discard recycling requires valid Asset shuffle input.");
        } else if (asset?.engineEffects.some(({ type }) => type === "on_gain_recover_all_and_discard")) {
          const maximumHealth = actor.maxHealth ?? actor.health ?? 0;
          const maximumSanity = actor.maxSanity ?? actor.sanity ?? 0;
          actor.health = recoverResource(actor.health ?? 0, maximumHealth, maximumHealth).value;
          actor.sanity = recoverResource(actor.sanity ?? 0, maximumSanity, maximumSanity).value;
          next.assetDiscardIds.push(assetId);
          events.push({ type: "ASSET_DISCARDED", playerId: actorPlayerId, assetId, reason: "on_gain_effect" });
        } else {
          actor.assetIds.push(assetId);
        }
      }
      if (!refillAssetReserve(next, context)) return failure("RANDOM_INPUT_REQUIRED", "Reserve refill requires valid Asset shuffle input.");
      events.push({ type: "RESERVE_REFILLED", assetIds: [...next.reserveAssetIds] });
      completeAction(next, actorIndex, "acquire_assets", events);
      return success(next, events);
    }
    if (decision.continuation === "acquire_assets_discard") {
      next.pendingDecision = undefined;
      const events: GameEvent[] = [{
        type: "DECISION_RESOLVED",
        decisionId: decision.id,
        playerId: actorPlayerId,
        selectedOptionIds: [...selections],
      }];
      const discardedAssetId = selections[0];
      if (discardedAssetId) {
        next.reserveAssetIds = next.reserveAssetIds.filter((assetId) => assetId !== discardedAssetId);
        next.assetDiscardIds.push(discardedAssetId);
        events.push({ type: "RESERVE_ASSET_DISCARDED", assetId: discardedAssetId });
      }
      if (!refillAssetReserve(next, context)) return failure("RANDOM_INPUT_REQUIRED", "Reserve refill requires valid Asset shuffle input.");
      events.push({ type: "RESERVE_REFILLED", assetIds: [...next.reserveAssetIds] });
      completeAction(next, actorIndex, "acquire_assets", events);
      return success(next, events);
    }
  }

  return { start, finishTest, resolveDecision };
}
