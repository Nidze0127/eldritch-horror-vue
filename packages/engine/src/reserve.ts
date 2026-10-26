import type { EngineContext, GameState } from "./index.js";
import { recycleEncounterAssets } from "./encounter-item-rewards.js";

export const bankruptcyId = "mythos_green_15";
export function reservePlacementBlocked(state: GameState): boolean {
  return state.ongoingMythosCardIds?.includes(bankruptcyId) ?? false;
}

/** Called inside a command's cloned transaction; refill never executes on-gain text. */
export function refillAssetReserve(state: GameState, context?: EngineContext): boolean {
  if (reservePlacementBlocked(state)) return true;
  if (!state.privateState.deckOrderById.assets) return true;
  const recycle = () => state.privateState.deckOrderById.assets!.length > 0 || state.assetDiscardIds.length === 0
    || !!context && recycleEncounterAssets(state, context);
  if (!recycle()) return false;
  while (state.reserveAssetIds.length < 4 && state.privateState.deckOrderById.assets!.length) {
    state.reserveAssetIds.push(state.privateState.deckOrderById.assets!.shift()!);
    if (!recycle()) return false;
  }
  return true;
}
