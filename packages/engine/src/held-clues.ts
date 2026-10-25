import type { GameState } from "./index.js";

/** Transfers physical holdings only; callers validate and update public counts. */
export function transferHeldClues(state: GameState, fromId: string, toId: string, amount: number): boolean {
  if (!state.privateState.tokenPoolById.clues || amount === 0) return true;
  const from = state.privateState.tokenPoolById[`held_clues:${fromId}`];
  const to = state.privateState.tokenPoolById[`held_clues:${toId}`];
  if (!from || !to || from.length < amount) return false;
  to.push(...from.splice(0, amount));
  return true;
}
