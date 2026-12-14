import type { GameEvent, LocationId } from "@eldritch/protocol";
import { failure, success } from "./command-result.js";
import type { EngineContext } from "./engine-context.js";
import type { CommandResult, GameContent, GameState } from "./index.js";

/** Internal Clue effect; a location override supports effects that ignore the token's printed space. */
export function spawnClueFromPool(state: GameState, content: GameContent, context: EngineContext, atLocationId?: LocationId): CommandResult {
  if (state.gameResult) return failure("GAME_ENDED", "The game has ended.");
  if (state.phase === "lobby") return failure("WRONG_PHASE", "Clues cannot spawn before setup.");
  if (atLocationId && (!Object.hasOwn(content.map.locationTypes, atLocationId) || !content.map.locationTypes[atLocationId])) return failure("CLUE_CONTENT_MISSING", "The specified Clue space is not on the board.");
  const pool = state.privateState.tokenPoolById.clues;
  const discard = state.privateState.tokenPoolById.clue_discard ?? [];
  if (!pool) return failure("CLUE_CONTENT_MISSING", "The Clue pool is not initialized.");
  if (!pool.length && !discard.length) return failure("CLUE_UNAVAILABLE", "No Clue token remains available.");
  const available = pool.length ? pool : context.shuffle(discard);
  const { token: clueId, remaining } = context.drawToken(available);
  const token = content.clues?.find(clue => clue.id === clueId);
  if (!token) return failure("CLUE_CONTENT_MISSING", "The drawn Clue is missing from the token catalog.");
  const locationId = atLocationId ?? token.locationId;
  if (!Object.hasOwn(content.map.locationTypes, locationId) || !content.map.locationTypes[locationId]) return failure("CLUE_CONTENT_MISSING", "The Clue's printed space is not on the board.");
  const id = context.createId();
  if (state.boardClues?.some(clue => clue.id === id)) return failure("CLUE_CONTENT_MISSING", "The Clue marker ID is already in use.");
  const next = structuredClone(state);
  next.privateState.tokenPoolById.clues = remaining;
  if (!pool.length) next.privateState.tokenPoolById.clue_discard = [];
  next.privateState.tokenPoolById[`board_clue:${id}`] = [clueId];
  next.boardClues = [...(next.boardClues ?? []), { id, locationId }];
  return success(next, [{ type: "CLUE_SPAWNED", clueId: id, locationId }]);
}

/** Internal Mythos icon step; the caller must resolve preceding printed icons first. */
export function spawnMythosClues(state: GameState, content: GameContent, context: EngineContext): CommandResult {
  if (state.gameResult) return failure("GAME_ENDED", "The game has ended.");
  if (state.phase !== "mythos" || !state.currentMythosCardId || state.pendingDecision || state.activeTest || state.pendingDefeat) {
    return failure("WRONG_PHASE", "A revealed Mythos card is required to spawn Clues.");
  }
  if (state.resolvedMythosClueCardId === state.currentMythosCardId) return failure("MYTHOS_CARD_ACTIVE", "This card's Clue icon has already resolved.");
  const card = content.mythosCards?.find(candidate => candidate.id === state.currentMythosCardId);
  if (!card?.icons?.some(icon => icon.type === "spawn_clues")) return failure("MYTHOS_CONTENT_MISSING", "The revealed card has no verified Clue icon.");
  if (card.icons.findIndex(icon => icon.type === "spawn_clues") !== (state.currentMythosIconIndex ?? 0)) {
    return failure("MYTHOS_CARD_ACTIVE", "Resolve preceding Mythos icons first.");
  }
  const count = content.referenceCards?.find(reference => reference.playerCount === state.players.length)?.spawnClues;
  if (!count || !Number.isSafeInteger(count)) return failure("MYTHOS_CONTENT_MISSING", "The Clue icon count is missing from the reference card.");
  let next = structuredClone(state);
  const events: GameEvent[] = [];
  for (let index = 0; index < count; index += 1) {
    if (!next.privateState.tokenPoolById.clues?.length && !next.privateState.tokenPoolById.clue_discard?.length) break;
    const spawned = spawnClueFromPool(next, content, context);
    if (!spawned.ok) return spawned;
    next = spawned.state;
    events.push(...spawned.events);
  }
  next.resolvedMythosClueCardId = state.currentMythosCardId;
  next.currentMythosIconIndex = (state.currentMythosIconIndex ?? 0) + 1;
  next.stateVersion = state.stateVersion;
  return success(next, events);
}

/** Internal printed encounter effect; never accepts a client-authored outcome. */
export function resolveBoardClueEffect(state: GameState, markerId: string, effect: { kind: "discard" } | { kind: "relocate"; locationId: LocationId }, content: GameContent): CommandResult {
  if (state.gameResult) return failure("GAME_ENDED", "The game has ended.");
  if (state.phase !== "encounter") return failure("WRONG_PHASE", "Research Clue effects resolve during encounters.");
  const marker = state.boardClues?.find(clue => clue.id === markerId);
  if (!marker) return failure("CLUE_UNAVAILABLE", "The encountered Clue is no longer on the board.");
  const physical = state.privateState.tokenPoolById[`board_clue:${markerId}`];
  if (!physical || physical.length !== 1 || !content.clues?.some(clue => clue.id === physical[0])) return failure("CLUE_CONTENT_MISSING", "The encountered physical Clue is unavailable.");
  if (effect.kind === "relocate" && (!Object.hasOwn(content.map.locationTypes, effect.locationId) || !content.map.locationTypes[effect.locationId])) return failure("CLUE_CONTENT_MISSING", "The destination is not on the board.");
  const next = structuredClone(state);
  if (effect.kind === "relocate") {
    next.boardClues!.find(clue => clue.id === markerId)!.locationId = effect.locationId;
    return success(next, [{ type: "CLUE_RELOCATED", clueId: markerId, fromLocationId: marker.locationId, locationId: effect.locationId }]);
  }
  next.boardClues = next.boardClues!.filter(clue => clue.id !== markerId);
  next.privateState.tokenPoolById.clue_discard = [...(next.privateState.tokenPoolById.clue_discard ?? []), physical[0]!];
  delete next.privateState.tokenPoolById[`board_clue:${markerId}`];
  return success(next, [{ type: "CLUE_DISCARDED", clueId: markerId, locationId: marker.locationId }]);
}

export function heldClueKey(playerId: string): string { return `held_clues:${playerId}`; }

export function discardHeldClues(state: GameState, playerId: string, amount: number): boolean {
  if (!state.privateState.tokenPoolById.clues) return true; // Legacy fixtures without physical Clue content.
  const held = state.privateState.tokenPoolById[heldClueKey(playerId)];
  if (!held || held.length < amount) return false;
  (state.privateState.tokenPoolById.clue_discard ??= []).push(...held.splice(0, amount));
  return true;
}
