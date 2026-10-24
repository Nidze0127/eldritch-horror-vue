import type { EngineContext, GameContent, GameState } from "./index.js";
import { buildArtifactDeck } from "./setup.js";

/** Include unavailable defeated holdings as physical cards, never searchable supply. */
export function artifactPhysicalIds(state: GameState): string[] {
  return [...(state.privateState.deckOrderById.artifacts ?? []), ...(state.artifactDiscardIds ?? []),
    ...state.players.flatMap(holder => holder.artifactIds ?? []),
    ...(state.defeatedInvestigators ?? []).flatMap(sheet => sheet.artifactIds ?? [])];
}
export function artifactSupplyIsValid(state: GameState, content: GameContent): boolean {
  const catalog = content.artifacts?.map(card => card.id), physical = artifactPhysicalIds(state);
  return !!catalog && !!state.privateState.deckOrderById.artifacts && new Set(catalog).size === catalog.length
    && physical.length === catalog.length && new Set(physical).size === physical.length && physical.every(id => catalog.includes(id));
}
/** Call only on an atomic working copy. Never shuffle discard into a nonempty deck. */
export function recycleArtifacts(state: GameState, context?: EngineContext): boolean {
  if (state.privateState.deckOrderById.artifacts?.length || !state.artifactDiscardIds?.length) return true;
  const discard = state.artifactDiscardIds;
  try {
    if (discard.length > 1 && !context) return false;
    const deck = discard.length > 1 ? buildArtifactDeck(discard, items => context!.shuffle(items)) : [...discard];
    state.privateState.deckOrderById.artifacts = deck;
    state.artifactDiscardIds = [];
    return true;
  } catch { return false; }
}
