import { physicalAssetIsUnique } from "./encounter-assets.js";
import type { GameEvent, PendingDecision } from "@eldritch/protocol";
import { failure, success } from "./command-result.js";
import type { EngineContext } from "./engine-context.js";
import type { CommandResult, GameContent, GameState } from "./index.js";
import { strangeSightingsId, validateMythosZones } from "./mythos-zones.js";
import { patrollingId } from "./patrolling.js";
import { bankruptcyId, refillAssetReserve } from "./reserve.js";

// Only scan-verified combat Assets without a Reckoning trigger. Empty engineEffects alone is insufficient.
const combatOnlyAssets = new Set(["asset_45_automatic", "asset_38_revolver", "asset_kerosene"]);

interface ReckoningHandlers {
  resolveConditionReckoning(state: GameState, playerId: string, cardId: string, content: GameContent, context: EngineContext): CommandResult;
  continuePatrolling(state: GameState, content: GameContent, context: EngineContext, mode: "reckoning"): CommandResult;
}

export function resumeReckoningOrder(
  state: GameState, next: GameState, content: GameContent, context: EngineContext | undefined,
  actorPlayerId: string, decision: PendingDecision, selections: readonly string[], handlers: ReckoningHandlers,
): CommandResult {
  if (!context) return failure("RANDOM_INPUT_REQUIRED", "Ongoing Reckoning requires server context.");
  const sources = state.ongoingMythosCardIds ?? [];
  if (actorPlayerId !== state.leadInvestigatorId || decision.kind !== "choose_mythos_reckoning"
    || decision.minSelections !== 1 || decision.maxSelections !== 1 || selections.length !== 1
    || sources.length < 2 || decision.optionIds.length !== sources.length
    || new Set(decision.optionIds).size !== sources.length || sources.some(id => !decision.optionIds.includes(id))) {
    return failure("MYTHOS_CONTENT_MISSING", "The Ongoing Reckoning choice no longer matches its sources.");
  }
  next.pendingDecision = undefined;
  const resolved = resolveReckoning(next, content, context, handlers, selections[0]);
  if (!resolved.ok) return resolved;
  resolved.state.stateVersion = state.stateVersion + 1;
  return { ...resolved, events: [{ type: "DECISION_RESOLVED", decisionId: decision.id, playerId: actorPlayerId, selectedOptionIds: [...selections] }, ...resolved.events] };
}

export function resolveReckoning(
  state: GameState, content: GameContent, context: EngineContext,
  handlers: ReckoningHandlers, firstSourceId?: string,
): CommandResult {
  const invalidZones = validateMythosZones(state, content);
  if (invalidZones) return invalidZones;
  if (state.gameResult) return failure("GAME_ENDED", "The game has ended.");
  if (state.phase !== "mythos" || !state.currentMythosCardId || state.pendingDecision || state.activeTest || state.pendingDefeat) {
    return failure("WRONG_PHASE", "A revealed Mythos card is required for Reckoning.");
  }
  const card = content.mythosCards?.find(candidate => candidate.id === state.currentMythosCardId);
  if (card?.icons?.[1]?.type !== "resolve_reckoning") return failure("MYTHOS_CONTENT_MISSING", "The revealed card has no verified Reckoning icon at this position.");
  if (state.currentMythosIconIndex !== 1) return failure("MYTHOS_CARD_ACTIVE", "Resolve preceding Mythos icons first.");
  const ancient = state.ancientOneId ? content.ancientOnes?.[state.ancientOneId] : undefined;
  const effects = ancient?.reckoningEffectIds;
  const seaReckoning = state.ancientOneId === "cthulhu" && effects?.length === 1
    && effects[0] === "cthulhu_sea_reckoning";
  if (!effects || state.awakened || (state.ancientOneId === "cthulhu" ? !seaReckoning : effects.length > 0)) {
    return failure("RECKONING_UNSUPPORTED", "The Ancient One's Reckoning is not executable yet.");
  }
  for (const instance of state.monsters ?? []) {
    const monster = content.monsters?.find(candidate => candidate.id === instance.monsterId);
    if (!monster) return failure("MONSTER_CONTENT_MISSING", "An on-board Monster is missing from content.");
    if (monster.reckoningEffect) return failure("RECKONING_UNSUPPORTED", "An on-board Monster has an unsupported Reckoning effect.");
  }
  if (!state.leadInvestigatorId) return failure("PLAYER_NOT_FOUND", "The Lead Investigator is missing.");
  const leadIndex = state.players.findIndex(player => player.id === state.leadInvestigatorId);
  if (leadIndex < 0) return failure("PLAYER_NOT_FOUND", "The Lead Investigator is missing.");
  const ordered = [...state.players.slice(leadIndex), ...state.players.slice(0, leadIndex)].filter(player => !player.defeated && !player.eliminated);
  const conditionTriggers = new Map<string, string[]>();
  for (const player of ordered) {
    for (const id of player.assetIds) {
      if (!combatOnlyAssets.has(id)) return failure("RECKONING_UNSUPPORTED", "Possession Reckoning effects are not executable yet.");
      const matches = content.assets.filter(asset => asset.id === id);
      if (matches.length !== 1 || !physicalAssetIsUnique(state, id)) {
        return failure("ASSET_CONTENT_MISSING", "The held Asset must be unique in content and play.");
      }
      if (matches[0]!.engineEffects.length) return failure("RECKONING_UNSUPPORTED", "Unexpected effects on the held Asset.");
    }
    const held = player.conditionIds ?? [];
    if (new Set(held).size !== held.length) return failure("CONDITION_CONTENT_MISSING", "Duplicate held Condition identity.");
    const triggers: string[] = [];
    let detainedCount = 0;
    for (const id of held) {
      const matches = content.conditions?.filter(candidate => candidate.id === id) ?? [];
      const condition = matches[0];
      if (!condition || matches.length !== 1) return failure("CONDITION_CONTENT_MISSING", "A held Condition is missing or ambiguous in content.");
      if (id.startsWith("condition_detained_") && condition.kind !== "detained") return failure("CONDITION_CONTENT_MISSING", "Detained front identity and kind disagree.");
      if (condition.kind === "detained") {
        // The verified Detained front has no Reckoning icon; its encounter flip is a separate trigger.
        const physical = [...state.players.flatMap(p => p.conditionIds ?? []), ...Object.entries(state.privateState.tokenPoolById).filter(([key]) => key.startsWith("condition:")).flatMap(([, pool]) => pool)];
        if (!/^condition_detained_0[1-3]$/.test(id) || ++detainedCount > 1 || physical.filter(copy => copy === id).length !== 1) {
          return failure("CONDITION_CONTENT_MISSING", "The nontriggering Detained front is not a unique canonical copy.");
        }
        continue;
      }
      if (condition.kind !== "blessed" && condition.kind !== "cursed") {
        return failure("RECKONING_UNSUPPORTED", "A held Condition's Reckoning is not executable yet.");
      }
      triggers.push(id);
    }
    if (triggers.length > 1) return failure("RECKONING_UNSUPPORTED", "Multiple Condition triggers require investigator-selected Reckoning order.");
    conditionTriggers.set(player.id, triggers);
  }
  let next = structuredClone(state);
  // Monsters precede the Ancient One, then Ongoing cards and possessions.
  // Resuming an Ongoing choice can re-enter here with tokens already placed.
  if (seaReckoning) {
    const locations = new Set(next.eldritchTokenLocationIds);
    for (const player of ordered) {
      const location = player.locationId;
      if (!location || !content.map.locationTypes[location]) {
        return failure("RECKONING_UNSUPPORTED", "Cannot determine the investigator's space for Reckoning.");
      }
      if (content.map.locationTypes[location] === "sea") locations.add(location);
    }
    if (locations.size) next.eldritchTokenLocationIds = [...locations];
  }
  const events: GameEvent[] = [];
  const sources = [...(next.ongoingMythosCardIds ?? [])];
  if (firstSourceId && !sources.includes(firstSourceId)) return failure("MYTHOS_CONTENT_MISSING", "The selected Ongoing source is no longer retained.");
  if (sources.length > 1 && !firstSourceId) {
    next.pendingDecision = { id: context.createId(), kind: "choose_mythos_reckoning", playerId: state.leadInvestigatorId,
      visibility: "public", prompt: "Choose the Ongoing Mythos card to resolve first.", optionIds: sources,
      optionLabels: { [strangeSightingsId]: "Strange Sightings", [bankruptcyId]: "Driven to Bankruptcy", [patrollingId]: "Patrolling the Border" },
      minSelections: 1, maxSelections: 1, continuation: "mythos_reckoning_order" };
    return success(next, []);
  }
  const sourceOrder = firstSourceId ? [firstSourceId] : sources;
  for (const cardId of sourceOrder) {
    if (cardId === patrollingId) {
      const resolved = handlers.continuePatrolling(next, content, context, "reckoning");
      if (!resolved.ok) return resolved;
      resolved.state.stateVersion = state.stateVersion + 1;
      return { ...resolved, events: [...events, ...resolved.events] };
    }
    next.ongoingMythosCardIds = next.ongoingMythosCardIds!.filter(id => id !== cardId);
    next.mythosDiscardIds = [...(next.mythosDiscardIds ?? []), cardId];
    events.push({ type: "MYTHOS_CARD_DISCARDED", cardId });
    if (cardId === bankruptcyId) {
      if (!next.privateState.deckOrderById.assets) return failure("ASSET_CONTENT_MISSING", "The Asset deck is not initialized.");
      if (!refillAssetReserve(next, context)) return failure("RANDOM_INPUT_REQUIRED", "Bankruptcy refill requires valid Asset shuffle input.");
      events.push({ type: "RESERVE_REFILLED", assetIds: [...next.reserveAssetIds] });
    }
  }
  if (next.ongoingMythosCardIds?.length) {
    const resolved = resolveReckoning(next, content, context, handlers);
    if (!resolved.ok) return resolved;
    resolved.state.stateVersion = state.stateVersion + 1;
    return { ...resolved, events: [...events, ...resolved.events] };
  }
  for (const player of ordered) {
    const cardId = conditionTriggers.get(player.id)?.[0];
    if (!cardId) continue;
    const resolved = handlers.resolveConditionReckoning(next, player.id, cardId, content, context);
    if (!resolved.ok) return resolved;
    next = resolved.state;
    events.push(...resolved.events);
  }
  next.currentMythosIconIndex = 2;
  next.stateVersion = state.stateVersion;
  return success(next, events);
}
