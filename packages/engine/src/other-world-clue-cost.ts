import type { GameState } from "./index.js";
import type { LocationEncounterEffect } from "./encounter-instructions.js";

/** Only a single, explicit spend is supported; mixed costs remain closed. */
export function otherWorldClueCost(state: GameState, cost: readonly LocationEncounterEffect[]): number | undefined {
  const effect = cost[0];
  return state.pendingLocationEncounter?.deck === "other_world" && cost.length === 1
    && effect?.kind === "clues" && Number.isSafeInteger(effect.amount) && effect.amount < 0
    ? -effect.amount : undefined;
}
