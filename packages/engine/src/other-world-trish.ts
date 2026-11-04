import type { GameState } from "./index.js";

/** Trish's two-die Clue reroll is not yet implemented in Other World encounters. */
export function otherWorldTrishUnsupported(state: GameState, playerId: string, dicePool: number): boolean {
  const player = state.players.find(candidate => candidate.id === playerId);
  return !!player && dicePool >= 2 && player.clues > 0 && !!player.locationId
    && state.players.some(candidate => !candidate.defeated && !candidate.eliminated
      && candidate.locationId === player.locationId && candidate.investigatorId === "trish_scarborough");
}

/** A later instruction can grant Clues before a test; reject before drawing. */
export function otherWorldTrishPresent(state: GameState, playerId: string): boolean {
  const player = state.players.find(candidate => candidate.id === playerId);
  return !!player?.locationId && state.players.some(candidate => !candidate.defeated && !candidate.eliminated
    && candidate.locationId === player.locationId && candidate.investigatorId === "trish_scarborough");
}
