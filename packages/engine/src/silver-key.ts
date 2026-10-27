import { artifactSupplyIsValid } from "./artifact-lifecycle.js";
import type { GameContent, GameState } from "./index.js";

export const silverKeyId = "artifact_the_silver_key";

/** Action/payment slice only; test usage is deliberately not initialized here. */
export interface PrivateSilverKeyUsage {
  schemaVersion: 1;
  round: number;
  discountUsedRound?: number;
}

export function silverKeyUsageIsValid(state: GameState): boolean {
  const usage = state.privateState.silverKey;
  return !!usage && typeof usage === "object" && !Array.isArray(usage)
    && Object.keys(usage).every(key => ["schemaVersion", "round", "discountUsedRound"].includes(key))
    && usage.schemaVersion === 1 && Number.isSafeInteger(state.turnNumber) && state.turnNumber >= 1
    && usage.round === state.turnNumber
    && (usage.discountUsedRound === undefined || usage.discountUsedRound === state.turnNumber);
}

/** Exact canonical source, with presence and absence in every physical zone. */
export function silverKeyStateBinding(state: GameState, content: GameContent): string | undefined {
  const definitions = content.artifacts?.filter(card => card.id === silverKeyId) ?? [];
  const card = definitions[0], effect = card?.engineEffects?.[0];
  if (definitions.length !== 1 || !card || !Array.isArray(card.traits) || card.traits.length !== 2
    || !card.traits.includes("item") || !card.traits.includes("magical")
    || card.engineEffects?.length !== 1 || effect?.type !== "clue_discount_and_other_world_reroll"
    || Object.keys(effect).length !== 3 || effect.clueDiscount !== 1 || effect.rerollDice !== 1
    || !artifactSupplyIsValid(state, content) || !silverKeyUsageIsValid(state)) return undefined;
  return JSON.stringify({
    source: silverKeyId, traits: [...card.traits].sort(), effect,
    deck: state.privateState.deckOrderById.artifacts!.includes(silverKeyId),
    discard: (state.artifactDiscardIds ?? []).includes(silverKeyId),
    holders: state.players.map(holder => [holder.id, !!holder.defeated, !!holder.eliminated, (holder.artifactIds ?? []).includes(silverKeyId)]),
    defeated: (state.defeatedInvestigators ?? []).map(sheet => [sheet.investigatorId, (sheet.artifactIds ?? []).includes(silverKeyId)]),
    usage: state.privateState.silverKey,
  });
}

export function silverKeyDiscountBinding(state: GameState, playerId: string, content: GameContent): string | undefined {
  const player = state.players.find(player => player.id === playerId);
  if (!player || player.defeated || player.eliminated || !player.artifactIds?.includes(silverKeyId)
    || state.privateState.silverKey?.discountUsedRound !== undefined) return undefined;
  return silverKeyStateBinding(state, content);
}
