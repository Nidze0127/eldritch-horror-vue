import { discardHeldClues } from "./board-clues.js";
import type { GameEvent } from "@eldritch/protocol";
import { failure, success } from "./command-result.js";
import { publicConditionId, resolveBoonBaneGain } from "./conditions.js";
import type { EngineContext } from "./engine-context.js";
import { gainCluesFromPool, type CommandResult, type ConditionBackEffect, type EnginePlayer, type GameContent, type GameState } from "./index.js";
import { recoverResource } from "./resources.js";

export function conditionPoolKey(kind: string): string {
  return `condition:${kind}`;
}

const restRecoverableKinds = new Set(["amnesia", "leg_injury", "internal_injury", "paranoia", "hallucinations", "back_injury"]);

export function recoverableConditionIds(player: EnginePlayer, content: GameContent): string[] {
  return (player.conditionIds ?? []).filter(id => restRecoverableKinds.has(content.conditions?.find(card => card.id === id)?.kind ?? "")).map(publicConditionId);
}

export function returnConditionToPool(state: GameState, player: EnginePlayer, cardId: string, content: GameContent): boolean {
  const condition = content.conditions?.find(card => card.id === cardId);
  if (!condition || !player.conditionIds?.includes(cardId)) return false;
  player.conditionIds = player.conditionIds.filter(id => id !== cardId);
  const key = conditionPoolKey(condition.kind);
  state.privateState.tokenPoolById[key] = [...(state.privateState.tokenPoolById[key] ?? []), cardId];
  return true;
}

/** Internal rule effect. The client cannot grant itself a Condition. */
export function gainCondition(state: GameState, playerId: string, kind: string, content: GameContent, context: EngineContext): CommandResult {
  if (state.gameResult) return failure("GAME_ENDED", "The game has ended.");
  if (state.phase === "lobby") return failure("WRONG_PHASE", "Conditions cannot be gained before setup.");
  const player = state.players.find(candidate => candidate.id === playerId);
  if (!player) return failure("PLAYER_NOT_FOUND", "Investigator not found.");
  if (player.defeated || player.eliminated) return failure("INVESTIGATOR_DEFEATED", "No active investigator can gain a Condition.");
  if (kind === "madness" || kind === "injury") {
    if (kind === "injury") {
      const invalid = validateInjurySupply(state, content);
      if (invalid) return invalid;
    }
    const definitions = content.conditions?.filter(card => card.trait === kind) ?? [];
    if (!definitions.length) return failure("CONDITION_CONTENT_MISSING", "Condition traits are missing from content.");
    const kinds = [...new Set(definitions.map(card => card.kind))];
    const pool = kinds.flatMap(conditionKind => state.privateState.tokenPoolById[conditionPoolKey(conditionKind)] ?? []);
    if (!pool.length) return failure("CONDITION_UNAVAILABLE", "No matching trait Condition remains available.");
    const { token } = context.drawToken(pool);
    const definition = definitions.find(card => card.id === token);
    if (!definition) return failure("CONDITION_CONTENT_MISSING", "The drawn trait Condition is missing.");
    if (player.conditionIds?.some(id => content.conditions?.find(card => card.id === id)?.kind === definition.kind)) {
      return success(structuredClone(state), [{ type: "CONDITION_GAIN_PREVENTED", playerId, kind: definition.kind }]);
    }
    const next = structuredClone(state);
    next.privateState.tokenPoolById[conditionPoolKey(definition.kind)] = next.privateState.tokenPoolById[conditionPoolKey(definition.kind)]!.filter(id => id !== token);
    const recipient = next.players.find(candidate => candidate.id === playerId)!;
    recipient.conditionIds = [...(recipient.conditionIds ?? []), token];
    return success(next, [{ type: "CONDITION_GAINED", playerId, conditionId: publicConditionId(token) }]);
  }
  if (!content.conditions?.some(card => card.kind === kind)) return failure("CONDITION_CONTENT_MISSING", "Condition kind is missing from content.");
  const owned = player.conditionIds ?? [];
  if (kind === "blessed" || kind === "cursed") {
    const replacement = resolveBoonBaneGain(owned, kind);
    if (replacement.type === "discard_opposite") return discardCondition(state, playerId, replacement.cardId, content);
    if (replacement.type === "flip_existing") return resolveConditionFlip(state, playerId, replacement.cardId, content, context);
  } else if (owned.some(id => content.conditions?.find(card => card.id === id)?.kind === kind)) {
    return success(structuredClone(state), [{ type: "CONDITION_GAIN_PREVENTED", playerId, kind }]);
  }
  const key = conditionPoolKey(kind);
  const pool = state.privateState.tokenPoolById[key];
  if (!pool?.length) return failure("CONDITION_UNAVAILABLE", "No copy of that Condition remains available.");
  const { token, remaining } = context.drawToken(pool);
  const next = structuredClone(state);
  next.privateState.tokenPoolById[key] = remaining;
  const recipient = next.players.find(candidate => candidate.id === playerId)!;
  recipient.conditionIds = [...(recipient.conditionIds ?? []), token];
  return success(next, [{ type: "CONDITION_GAINED", playerId, conditionId: publicConditionId(token) }]);
}

/** Internal effect and cleanup path; returns the physical card to its matching supply. */
export function discardCondition(state: GameState, playerId: string, cardId: string, content: GameContent): CommandResult {
  const next = structuredClone(state);
  const player = next.players.find(candidate => candidate.id === playerId);
  if (!player) return failure("PLAYER_NOT_FOUND", "Investigator not found.");
  if (!returnConditionToPool(next, player, cardId, content)) return failure("CONDITION_NOT_HELD", "That Condition is not held by this investigator.");
  return success(next, [{ type: "CONDITION_DISCARDED", playerId, conditionId: publicConditionId(cardId) }]);
}

/** Resolves only atomic, transcribed reverse effects. The physical ID stays private. */
function resolveConditionFlip(state: GameState, playerId: string, cardId: string, content: GameContent, context: EngineContext): CommandResult {
  const definition = content.conditions?.find(card => card.id === cardId);
  const effect = definition?.backEffect;
  if (!effect) return failure("CONDITION_EFFECT_UNSUPPORTED", "This Condition's reverse effect is not executable yet.");
  const owner = state.players.find(player => player.id === playerId && player.conditionIds?.includes(cardId));
  if (!owner) return failure("CONDITION_NOT_HELD", "That Condition is not held by this investigator.");
  const next = structuredClone(state);
  return success(next, applyConditionBackEffect(next, playerId, cardId, content, effect, context));
}

export function applyConditionBackEffect(state: GameState, playerId: string, cardId: string, content: GameContent, effect: ConditionBackEffect, context: EngineContext): GameEvent[] {
  const recipient = state.players.find(player => player.id === playerId)!;
  const publicId = publicConditionId(cardId);
  const clueEvents: GameEvent[] = [];
  if (effect.type === "discard" || effect.type === "discard_all_clues_then_discard") {
    if (effect.type === "discard_all_clues_then_discard") {
      if (!discardHeldClues(state, playerId, recipient.clues)) return [];
      recipient.clues = 0;
    }
    returnConditionToPool(state, recipient, cardId, content);
  }
  else if (effect.type === "recover_health_and_sanity_then_flip_front") {
    recipient.health = recoverResource(recipient.health ?? 0, recipient.maxHealth ?? recipient.health ?? 0, effect.amount).value;
    recipient.sanity = recoverResource(recipient.sanity ?? 0, recipient.maxSanity ?? recipient.sanity ?? 0, effect.amount).value;
  } else if (effect.type === "gain_clues_then_flip_front") {
    if (state.privateState.tokenPoolById.clues) {
      const gained = gainCluesFromPool(state, playerId, effect.amount, content, context);
      if (!gained.ok) return [];
      state.privateState = gained.state.privateState;
      recipient.clues = gained.state.players.find(player => player.id === playerId)!.clues;
      clueEvents.push(...gained.events);
    } else recipient.clues += effect.amount; // Legacy fixtures without physical Clue content.
  }
  else if (effect.type === "become_delayed_then_flip_front") recipient.delayed = true;
  const events: GameEvent[] = [{ type: "CONDITION_BACK_RESOLVED", playerId, conditionId: publicId, effect: effect.type }];
  events.push(...clueEvents);
  if (effect.type === "become_delayed_then_flip_front") events.push({ type: "INVESTIGATOR_DELAYED", playerId });
  if (effect.type === "discard" || effect.type === "discard_all_clues_then_discard") events.push({ type: "CONDITION_DISCARDED", playerId, conditionId: publicId });
  return events;
}

export function validateInjurySupply(state: GameState, content: GameContent): CommandResult | undefined {
  const definitions = content.conditions?.filter(card => card.trait === "injury") ?? [];
  if (!definitions.length || new Set(definitions.map(card => card.id)).size !== definitions.length) return failure("CONDITION_CONTENT_MISSING", "Injury definitions are missing or duplicated.");
  const kinds = [...new Set(definitions.map(card => card.kind))];
  const physical: string[] = [];
  for (const kind of kinds) {
    const pool = state.privateState.tokenPoolById[conditionPoolKey(kind)];
    if (!pool || pool.some(id => !definitions.some(card => card.id === id && card.kind === kind))) return failure("CONDITION_CONTENT_MISSING", "Injury supply is inconsistent.");
    physical.push(...pool);
  }
  for (const player of state.players) for (const id of player.conditionIds ?? []) {
    const card = content.conditions?.find(card => card.id === id);
    if (!card) return failure("CONDITION_CONTENT_MISSING", "A held Condition is unknown.");
    if (card.trait === "injury") physical.push(id);
  }
  if (new Set(physical).size !== physical.length) return failure("CONDITION_CONTENT_MISSING", "Injury supply overlaps holdings.");
  return undefined;
}
