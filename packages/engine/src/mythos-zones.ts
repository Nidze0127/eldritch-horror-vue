import { failure } from "./command-result.js";
import { isPatrolling } from "./patrolling.js";
import { bankruptcyId } from "./reserve.js";
import type { GameContent, GameState } from "./index.js";

export const strangeSightingsId = "mythos_green_10";
export function isStrangeSightings(card: NonNullable<GameContent["mythosCards"]>[number]): boolean {
  return card.id === strangeSightingsId && card.color === "green" && card.kind === "ongoing"
    && card.effect?.type === "prevent_rest_discard_on_reckoning"
    && card.icons?.map(icon => icon.type).join(",") === "advance_omen,monster_surge,spawn_clues";
}
export function isBankruptcy(card: NonNullable<GameContent["mythosCards"]>[number]): boolean {
  return card.id === bankruptcyId && card.color === "green" && card.kind === "ongoing"
    && card.effect?.type === "reserve_bankruptcy" && Object.keys(card.effect).length === 1
    && card.icons?.map(icon => icon.type).join(",") === "advance_omen,monster_surge,spawn_clues";
}

/** Validate only revealed physical zones; setup-excluded cards are not assumed to be in the deck. */
export function validateMythosZones(state: GameState, content: GameContent): ReturnType<typeof failure> | undefined {
  const ongoing = state.ongoingMythosCardIds ?? [];
  const discarded = state.mythosDiscardIds ?? [];
  if (!Array.isArray(ongoing) || !Array.isArray(discarded)) return failure("MYTHOS_CONTENT_MISSING", "Invalid Mythos physical zones.");
  const ids = [...ongoing, ...discarded, ...(state.currentMythosCardId ? [state.currentMythosCardId] : []), ...(state.privateState.deckOrderById.mythos ?? [])];
  if (ids.some(id => typeof id !== "string") || new Set(ids).size !== ids.length) return failure("MYTHOS_CONTENT_MISSING", "Mythos physical identities overlap.");
  for (const id of ongoing) {
    const card = content.mythosCards?.find(card => card.id === id);
    if (!card || !isStrangeSightings(card) && !isBankruptcy(card) && !isPatrolling(card)) return failure("RECKONING_UNSUPPORTED", "An Ongoing Mythos source is not executable.");
  }
  if (discarded.some(id => !content.mythosCards?.some(card => card.id === id))) return failure("MYTHOS_CONTENT_MISSING", "A discarded Mythos card is missing.");
  return undefined;
}
