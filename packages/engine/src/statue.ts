import { artifactPhysicalIds } from "./artifact-lifecycle.js";
import type { EnginePlayer, GameContent, GameState } from "./index.js";
import { normanHasSubstitutionAvailable, validateInvestigatorAbilityUsage } from "./norman-clue-substitution.js";
import { silverKeyDiscountBinding } from "./silver-key.js";

export const statueId = "artifact_grotesque_statue";
export function hasStatueDefinition(content: GameContent): boolean {
  const definitions = content.artifacts?.filter(card => card.id === statueId) ?? [];
  const effects = definitions[0]?.engineEffects;
  return definitions.length === 1 && effects?.length === 2
    && effects[0]?.type === "on_gain_from_deck_clues" && effects[0].amount === 5
    && effects[1]?.type === "once_round_spend_clue_prevent_sanity" && effects[1].clueCost === 1;
}
export function uniqueStatue(state: GameState, player: EnginePlayer, content: GameContent): boolean {
  const physical = artifactPhysicalIds(state);
  return hasStatueDefinition(content) && !!player.artifactIds?.includes(statueId) && physical.filter(id => id === statueId).length === 1;
}
/** Strict physical conservation shared by acquisition and printed payment. */
export function artifactCluesAreValid(state: GameState, content: GameContent): boolean {
  const pools = state.privateState.tokenPoolById;
  const physical = Object.entries(pools).filter(([key]) => key === "clues" || key === "clue_discard" || key.startsWith("held_clues:") || key.startsWith("board_clue:") || key.startsWith("defeated_clues:")).flatMap(([, ids]) => ids);
  const markers = state.boardClues ?? [];
  const defeated = state.defeatedInvestigators ?? [];
  return new Set(markers.map(marker => marker.id)).size === markers.length
    && markers.every(marker => Object.hasOwn(content.map.locationTypes, marker.locationId) && !!content.map.locationTypes[marker.locationId] && pools[`board_clue:${marker.id}`]?.length === 1)
    && Object.entries(pools).every(([key]) => !key.startsWith("board_clue:") || markers.some(marker => key === `board_clue:${marker.id}`))
    && !!pools.clues && !!content.clues && new Set(content.clues.map(card => card.id)).size === content.clues.length && physical.length === content.clues.length
    && new Set(physical).size === physical.length && physical.every(id => content.clues!.some(card => card.id === id))
    && Object.entries(pools).every(([key, ids]) => !key.startsWith("held_clues:") || ids.length === 0 || state.players.some(player => key === `held_clues:${player.id}`))
    && new Set(defeated.map(sheet => sheet.investigatorId)).size === defeated.length
    && Object.entries(pools).every(([key, ids]) => !key.startsWith("defeated_clues:") || ids.length === 0 || defeated.some(sheet => key === `defeated_clues:${sheet.investigatorId}`))
    && defeated.every(sheet => Number.isSafeInteger(sheet.clues) && sheet.clues >= 0 && (pools[`defeated_clues:${sheet.investigatorId}`]?.length ?? 0) === sheet.clues)
    && state.players.every(player => Number.isSafeInteger(player.clues) && player.clues >= 0 && (pools[`held_clues:${player.id}`]?.length ?? 0) === player.clues);
}
export function canUseStatue(state: GameState, player: EnginePlayer, content: GameContent): boolean {
  return !player.defeated && !player.eliminated && uniqueStatue(state, player, content) && artifactCluesAreValid(state, content)
    && (player.clues > 0 || !!silverKeyDiscountBinding(state, player.id, content) || !validateInvestigatorAbilityUsage(state) && normanHasSubstitutionAvailable(state, player.id)) && !state.privateState.usedStatueIds?.includes(statueId);
}
