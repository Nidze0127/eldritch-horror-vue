import type { EngineContext, GameState } from "./index.js";
import { recycleEncounterAssets } from "./encounter-item-rewards.js";

/** Called inside a command's cloned transaction; refill never executes on-gain text. */
export function refillAssetReserve(state: GameState, context?: EngineContext): boolean {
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
