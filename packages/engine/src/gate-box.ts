import { artifactPhysicalIds, artifactSupplyIsValid } from "./artifact-lifecycle.js";
import type { CommandResult, EnginePlayer, GameContent, GameState } from "./index.js";

export const gateBoxId = "artifact_gate_box";
export function hasGateBoxDefinition(content: GameContent): boolean {
  const cards = content.artifacts?.filter(card => card.id === gateBoxId) ?? [];
  const card = cards[0], effect = card?.engineEffects?.[0];
  return cards.length === 1 && card?.traits?.length === 2 && card.traits.includes("item") && card.traits.includes("magical")
    && card.engineEffects?.length === 1 && effect?.type === "other_world_aura_and_closure_clue"
    && effect.dice === 1 && effect.clues === 1 && Object.keys(effect).sort().join() === "clues,dice,type";
}
export function hasUniqueGateBox(state: GameState, player: EnginePlayer, content: GameContent): boolean {
  return !player.defeated && !player.eliminated && !!player.artifactIds?.includes(gateBoxId)
    && hasGateBoxDefinition(content) && artifactSupplyIsValid(state, content)
    && artifactPhysicalIds(state).filter(id => id === gateBoxId).length === 1;
}
/** Explicit private source consistency tuple, including absence. Never a public authentication token. */
export function gateBoxSnapshot(state: GameState, content: GameContent): string {
  const p = state.pendingLocationEncounter;
  const count = (ids: readonly string[] | undefined) => ids?.filter(id => id === gateBoxId).length ?? 0;
  return JSON.stringify([1, p?.playerId ?? null, p?.cardId ?? null, p?.deck ?? null, p?.gateId ?? null, p?.gateLocationId ?? null,
    content.artifacts?.filter(card => card.id === gateBoxId).map(card => [card.traits ?? null, card.engineEffects ?? null]) ?? [],
    state.players.map(holder => [holder.id, holder.locationId ?? null, holder.defeated ?? false, holder.eliminated ?? false, count(holder.artifactIds)]),
    count(state.privateState.deckOrderById.artifacts), count(state.artifactDiscardIds),
    (state.defeatedInvestigators ?? []).map(holder => [holder.investigatorId, count(holder.artifactIds)])]);
}
export function gateBoxSupplyIsValid(state: GameState, content: GameContent): boolean {
  return content.artifacts?.some(card => card.id === gateBoxId)
    ? hasGateBoxDefinition(content) && artifactSupplyIsValid(state, content) : !artifactPhysicalIds(state).includes(gateBoxId);
}
export function gateBoxBindingIsValid(state: GameState, content: GameContent): boolean {
  if (state.pendingLocationEncounter?.deck !== "other_world") return true;
  if (!gateBoxSupplyIsValid(state, content)) return false;
  const saved = state.pendingLocationEncounter.gateBoxBinding;
  if (saved !== undefined) return saved === gateBoxSnapshot(state, content);
  return !content.artifacts?.some(card => card.id === gateBoxId) && !artifactPhysicalIds(state).includes(gateBoxId);
}
export function otherWorldGateBoxBonus(state: GameState, player: EnginePlayer, content: GameContent): number {
  return state.pendingLocationEncounter?.deck === "other_world" && !!player.locationId
    && state.players.some(holder => holder.locationId === player.locationId && hasUniqueGateBox(state, holder, content)) ? 1 : 0;
}
/** Only call after validation of the input and a successful trusted transition. */
export function sealGateBoxResult(result: CommandResult, content: GameContent): CommandResult {
  if (result.ok && result.state.pendingLocationEncounter?.deck === "other_world") {
    result.state.pendingLocationEncounter.gateBoxBinding = gateBoxSnapshot(result.state, content);
  }
  return result;
}
