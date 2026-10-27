import type { GameContent, GameState } from "./index.js";
import { artifactCluesAreValid } from "./statue.js";
import { silverKeyDiscountBinding } from "./silver-key.js";
import {
  normanHasSubstitutionAvailable,
  spendNormanClueSubstitution,
  validateInvestigatorAbilityUsage,
} from "./norman-clue-substitution.js";

export type CluePaymentMode = "clues" | "norman" | "silver-key" | "silver-key-norman";

/** Private transient quote; callers own eligibility, events and atomic transitions. */
export interface CluePaymentQuote {
  playerId: string;
  nominalClues: number;
  mode: CluePaymentMode;
  cluesSpent: number;
  sanitySpent: 0 | 1;
  heldClueIds: string[];
  round: number;
  stateVersion: number;
  silverKeyBinding?: string;
}

export function quoteCluePayment(
  state: GameState, playerId: string, nominalClues: number,
  mode: CluePaymentMode, content: GameContent,
): CluePaymentQuote | undefined {
  const payers = state.players.filter(player => player.id === playerId);
  const player = payers[0];
  if (payers.length !== 1 || !player || player.defeated || player.eliminated
    || !Number.isSafeInteger(nominalClues) || nominalClues < 1
    || !["clues", "norman", "silver-key", "silver-key-norman"].includes(mode)
    || !artifactCluesAreValid(state, content)) return undefined;
  const useSilverKey = mode === "silver-key" || mode === "silver-key-norman";
  const silverKeyBinding = useSilverKey ? silverKeyDiscountBinding(state, playerId, content) : undefined;
  if (useSilverKey && !silverKeyBinding) return undefined;
  const sanitySpent = mode === "norman" || mode === "silver-key-norman" ? 1 : 0;
  if (sanitySpent && nominalClues - Number(useSilverKey) < 1) return undefined;
  if (sanitySpent && (validateInvestigatorAbilityUsage(state)
    || !normanHasSubstitutionAvailable(state, playerId))) return undefined;
  const cluesSpent = nominalClues - Number(useSilverKey) - sanitySpent;
  if (player.clues < cluesSpent) return undefined;
  return {
    playerId, nominalClues, mode, cluesSpent, sanitySpent,
    heldClueIds: [...(state.privateState.tokenPoolById[`held_clues:${playerId}`] ?? [])],
    round: state.turnNumber, stateVersion: state.stateVersion,
    ...(silverKeyBinding ? { silverKeyBinding } : {}),
  };
}

/** Revalidate first; rejection never touches resources or Norman's ledger. */
export function consumeCluePayment(
  state: GameState, quote: CluePaymentQuote, content: GameContent,
): boolean {
  const current = quoteCluePayment(state, quote.playerId, quote.nominalClues, quote.mode, content);
  if (!current || current.round !== quote.round || current.stateVersion !== quote.stateVersion
    || current.cluesSpent !== quote.cluesSpent || current.sanitySpent !== quote.sanitySpent
    || current.silverKeyBinding !== quote.silverKeyBinding
    || !Array.isArray(quote.heldClueIds) || current.heldClueIds.length !== quote.heldClueIds.length
    || current.heldClueIds.some((id, index) => id !== quote.heldClueIds[index])) return false;
  if (current.sanitySpent && !spendNormanClueSubstitution(state, current.playerId)) return false;
  if (current.silverKeyBinding) state.privateState.silverKey!.discountUsedRound = state.turnNumber;
  if (current.cluesSpent) {
    const held = state.privateState.tokenPoolById[`held_clues:${current.playerId}`]!;
    (state.privateState.tokenPoolById.clue_discard ??= []).push(...held.splice(0, current.cluesSpent));
    state.players.find(player => player.id === current.playerId)!.clues -= current.cluesSpent;
  }
  return true;
}
