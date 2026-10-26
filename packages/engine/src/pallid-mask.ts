import { artifactPhysicalIds } from "./artifact-lifecycle.js";
import type { EnginePlayer, GameContent, GameState } from "./index.js";

export const pallidMaskId = "artifact_pallid_mask";

export function hasPallidMaskDefinition(content: GameContent): boolean {
  const cards = content.artifacts?.filter(card => card.id === pallidMaskId) ?? [];
  const effects = cards[0]?.engineEffects;
  return cards.length === 1 && effects?.length === 1 && effects[0]?.type === "encounter_selection_ignore_monsters";
}

/** A companion cannot lend this passive, and every physical pile counts. */
export function hasUniquePallidMask(state: GameState, player: EnginePlayer, content: GameContent): boolean {
  return !player.defeated && !player.eliminated && !!player.artifactIds?.includes(pallidMaskId)
    && hasPallidMaskDefinition(content) && artifactPhysicalIds(state).filter(id => id === pallidMaskId).length === 1;
}

export function monstersBlockEncounterSelection(state: GameState, player: EnginePlayer, content: GameContent): boolean {
  const actual = state.monsters?.some(monster => monster.locationId === player.locationId) ?? false;
  // A summary without physical instances is not enough to authorize a bypass.
  if (!actual) return !!player.locationId && state.monsterLocationIds.includes(player.locationId);
  return !hasUniquePallidMask(state, player, content);
}
