import { spaceKind } from "@eldritch/protocol";
import type { GameEvent, LocationId } from "@eldritch/protocol";
import { failure, success } from "./command-result.js";
import type { EngineContext } from "./engine-context.js";
import { gainCondition, type CommandResult, type GameContent, type GameState } from "./index.js";

export function spawnMonsterFromCup(state: GameState, spawnLocationId: LocationId, content: GameContent, context: EngineContext): CommandResult {
  if (state.gameResult) return failure("GAME_ENDED", "The game has ended.");
  if (state.phase === "lobby") return failure("WRONG_PHASE", "Monsters cannot spawn before setup.");
  if (!spaceKind(content.map, spawnLocationId)) return failure("MONSTER_CONTENT_MISSING", "The spawn space is not on the map.");
  const cup = state.privateState.tokenPoolById.monsters;
  if (!cup?.length) return failure("MONSTER_UNAVAILABLE", "No normal Monster token remains in the cup.");
  const { token: monsterId, remaining } = context.drawToken(cup);
  const definition = content.monsters?.find(monster => monster.id === monsterId && monster.type === "normal");
  if (!definition) return failure("MONSTER_CONTENT_MISSING", "The drawn Monster is missing from the normal catalog.");
  if (definition.spawnEffect?.type === "unsupported") return failure("MONSTER_EFFECT_UNSUPPORTED", "The drawn Monster requires an unimplemented spawn effect.");
  const locationId = definition.spawnEffect?.type === "move_to" ? definition.spawnEffect.locationId : spawnLocationId;
  if (!spaceKind(content.map, locationId)) return failure("MONSTER_CONTENT_MISSING", "The Monster's spawn destination is not on the map.");
  const monsterInstanceId = context.createId();
  if (state.monsters?.some(monster => monster.id === monsterInstanceId)) return failure("MONSTER_CONTENT_MISSING", "The generated Monster instance ID is already in use.");
  let next = structuredClone(state);
  const events: GameEvent[] = [];
  if (definition.spawnEffect?.type === "curse_lead") {
    if (!next.leadInvestigatorId) return failure("PLAYER_NOT_FOUND", "The Lead Investigator is missing.");
    const gained = gainCondition(next, next.leadInvestigatorId, "cursed", content, context);
    if (gained.ok === false) {
      if (gained.error.code !== "CONDITION_UNAVAILABLE") return gained;
    } else {
      next = gained.state;
      next.stateVersion = state.stateVersion;
      events.push(...gained.events);
    }
  }
  next.privateState.tokenPoolById.monsters = remaining;
  next.monsters = [...(next.monsters ?? []), { id: monsterInstanceId, monsterId, locationId, damage: 0 }];
  next.monsterLocationIds = [...new Set(next.monsters.map(monster => monster.locationId))];
  events.unshift({ type: "MONSTER_SPAWNED", monsterInstanceId, monsterId, locationId, spawnLocationId });
  return success(next, events);
}

/** Draw the top physical Gate, then resolve its required Monster spawn atomically. */
export function openGateFromStack(state: GameState, content: GameContent, context: EngineContext): CommandResult {
  if (state.gameResult) return failure("GAME_ENDED", "The game has ended.");
  if (state.phase === "lobby") return failure("WRONG_PHASE", "Gates cannot open before setup.");
  const next = structuredClone(state);
  const stack = next.privateState.deckOrderById.gates;
  if (!stack) return failure("GATE_CONTENT_MISSING", "The Gate stack is not initialized.");
  if (!stack.length && next.discardedGateIds?.length) {
    next.privateState.deckOrderById.gates = context.shuffle(next.discardedGateIds);
    next.discardedGateIds = [];
  }
  const gateId = next.privateState.deckOrderById.gates[0];
  if (!gateId) return failure("GATE_UNAVAILABLE", "No Gate remains in the stack.");
  const gate = content.gates?.find(candidate => candidate.id === gateId);
  if (!gate || !spaceKind(content.map, gate.locationId) || state.activeGateIds?.includes(gateId)) {
    return failure("GATE_CONTENT_MISSING", "The next Gate is missing, misplaced, or already active.");
  }
  next.privateState.deckOrderById.gates.shift();
  if (!next.privateState.deckOrderById.gates.length && next.discardedGateIds?.length) {
    next.privateState.deckOrderById.gates = context.shuffle(next.discardedGateIds);
    next.discardedGateIds = [];
  }
  let opened = next;
  const events: GameEvent[] = [{ type: "GATE_OPENED", gateId, locationId: gate.locationId }];
  if (opened.privateState.tokenPoolById.monsters?.length) {
    const spawned = spawnMonsterFromCup(opened, gate.locationId, content, context);
    if (!spawned.ok) return spawned;
    opened = spawned.state;
    opened.stateVersion = state.stateVersion;
    events.push(...spawned.events);
  }
  opened.activeGateIds = [...(opened.activeGateIds ?? []), gateId];
  return success(opened, events);
}
