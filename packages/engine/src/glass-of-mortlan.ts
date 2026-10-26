import { artifactPhysicalIds, artifactSupplyIsValid } from "./artifact-lifecycle.js";
import type { CommandResult, EnginePlayer, GameContent, GameState } from "./index.js";

export const glassId = "artifact_glass_of_mortlan";
export function hasGlassDefinition(content: GameContent): boolean {
  const cards = content.artifacts?.filter(card => card.id === glassId) ?? [];
  const card = cards[0], effect = card?.engineEffects?.[0];
  return cards.length === 1 && card?.traits?.length === 2 && card.traits.includes("item") && card.traits.includes("magical")
    && card.engineEffects?.length === 1 && effect?.type === "spell_sixes_and_sanity_prevention"
    && effect.successes === 2 && effect.sanity === 1 && Object.keys(effect).sort().join() === "sanity,successes,type";
}
export function hasUniqueGlass(state: GameState, player: EnginePlayer, content: GameContent): boolean {
  return !player.defeated && !player.eliminated && !!player.artifactIds?.includes(glassId)
    && hasGlassDefinition(content) && artifactSupplyIsValid(state, content)
    && artifactPhysicalIds(state).filter(id => id === glassId).length === 1;
}
export function countSpellSuccesses(dice: readonly number[], threshold: number, player: EnginePlayer, content: GameContent): number {
  const weighted = player.artifactIds?.includes(glassId) && hasGlassDefinition(content);
  return dice.reduce((total, die) => total + (weighted && die === 6 ? 2 : die >= threshold ? 1 : 0), 0);
}
function snapshot(state: GameState, content: GameContent): string {
  const cast = state.privateState.spellCasting?.pending;
  const count = (ids: readonly string[] | undefined) => ids?.filter(id => id === glassId).length ?? 0;
  return JSON.stringify([1, cast?.casterPlayerId, cast?.sourcePhysicalId, cast?.startedTurnNumber,
    cast?.stage, cast?.recipientPlayerId ?? null, cast?.finalDice ?? null, cast?.finalSuccesses ?? null, cast?.pendingSanityLoss ?? null,
    content.artifacts?.filter(card => card.id === glassId).map(card => [card.traits, card.engineEffects]) ?? [],
    state.players.map(p => [p.id, p.defeated ?? false, p.eliminated ?? false, count(p.artifactIds)]),
    count(state.privateState.deckOrderById.artifacts), count(state.artifactDiscardIds),
    (state.defeatedInvestigators ?? []).map(p => [p.investigatorId, count(p.artifactIds)])]);
}
export function glassBindingIsValid(state: GameState, content: GameContent): boolean {
  const cast = state.privateState.spellCasting?.pending;
  if (!cast) return true;
  const present = content.artifacts?.some(card => card.id === glassId);
  if (!glassSupplyIsValid(state, content)) return false;
  return cast.glassBinding === undefined ? !present : cast.glassBinding === snapshot(state, content);
}
export function glassSupplyIsValid(state: GameState, content: GameContent): boolean {
  return content.artifacts?.some(card => card.id === glassId)
    ? hasGlassDefinition(content) && artifactSupplyIsValid(state, content) : !artifactPhysicalIds(state).includes(glassId);
}
export function sealGlassResult(result: CommandResult, content: GameContent): CommandResult {
  if (result.ok && result.state.privateState.spellCasting?.pending) result.state.privateState.spellCasting.pending.glassBinding = snapshot(result.state, content);
  return result;
}
