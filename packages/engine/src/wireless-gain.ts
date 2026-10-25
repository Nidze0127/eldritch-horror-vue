import type { GameEvent } from "@eldritch/protocol";
import type { EngineContext, GameContent, GameState } from "./index.js";
import { artifactCluesAreValid } from "./statue.js";
import { transferHeldClues } from "./held-clues.js";
import { purchaseSupplyValid } from "./sanctuary-gain.js";

export const wirelessId = "asset_wireless_report";
export interface WirelessCheckpoint {
  heldClueIds: string[];
  recipientClues: Record<string, string[]>;
  recipientId?: string;
}
export function exactWireless(content: GameContent): boolean {
  const cards = content.assets.filter(card => card.id === wirelessId), card = cards[0];
  return cards.length === 1 && card?.value === 1 && card.traits?.length === 2
    && card.traits.includes("service") && card.traits.includes("teamwork")
    && card.engineEffects.length === 1 && card.engineEffects[0]?.type === "on_gain_give_clues_and_discard"
    && Object.keys(card.engineEffects[0]).length === 1;
}
/** Physical faces stay exclusively in this private checkpoint, never in decisions. */
export function wirelessOptions(state: GameState, content: GameContent, playerId: string): WirelessCheckpoint | undefined {
  const owner = state.players.find(p => p.id === playerId);
  if (!owner?.investigatorId || !owner.locationId || owner.defeated || owner.eliminated || !exactWireless(content)
    || !artifactCluesAreValid(state, content) || !state.privateState.tokenPoolById[`held_clues:${playerId}`]) return undefined;
  const recipientClues: Record<string, string[]> = {};
  for (const p of state.players.filter(p => p.id !== playerId && p.investigatorId && p.locationId && !p.defeated && !p.eliminated)) {
    const held = state.privateState.tokenPoolById[`held_clues:${p.id}`];
    if (!held) return undefined;
    recipientClues[p.id] = [...held];
  }
  return { heldClueIds: [...state.privateState.tokenPoolById[`held_clues:${playerId}`]!], recipientClues };
}
function sameOrder(a: readonly string[] | undefined, b: readonly string[]): boolean {
  return !!a && a.length === b.length && a.every((id, i) => id === b[i]);
}
function amounts(n: number): string[] { return Array.from({length:n}, (_,i) => String(i+1)); }
export function wirelessResumeValid(state: GameState, content: GameContent): boolean {
  const q = state.privateState.purchaseGain, d = state.pendingDecision, bound = q?.wireless;
  if (!q || !d || !bound || q.activeAssetId !== wirelessId || q.playerId !== state.activePlayerId || q.playerId !== d.playerId
    || state.phase !== "action" || q.turnNumber !== state.turnNumber || q.actionsRemaining !== state.actionsRemaining || state.actionsRemaining < 1
    || state.activeTest || state.tradeOffer || state.pendingRest || q.decisionId !== d.id || d.kind !== "encounter_choice" || d.visibility !== "owner"
    || d.minSelections !== 0 || d.maxSelections !== 1 || !purchaseSupplyValid(state, content, [wirelessId,...q.remainingAssetIds])) return false;
  const actual = wirelessOptions(state, content, q.playerId);
  if (!actual || !sameOrder(bound.heldClueIds, actual.heldClueIds) || !bound.recipientClues
    || !sameOrder(Object.keys(bound.recipientClues), Object.keys(actual.recipientClues))
    || Object.keys(actual.recipientClues).some(id => !sameOrder(bound.recipientClues[id], actual.recipientClues[id]!))) return false;
  if (d.continuation === "wireless_recipient") return !bound.recipientId && sameOrder(d.optionIds, Object.keys(actual.recipientClues));
  return d.continuation === "wireless_amount" && !!bound.recipientId && !!actual.recipientClues[bound.recipientId]
    && sameOrder(d.optionIds, amounts(actual.heldClueIds.length));
}
export function advanceWireless(state: GameState, content: GameContent, context: EngineContext | undefined): string | undefined {
  const q = state.privateState.purchaseGain!, options = wirelessOptions(state, content, q.playerId);
  if (!options) return "Wireless Report source or physical Clue inventory is inconsistent.";
  if (!options.heldClueIds.length || !Object.keys(options.recipientClues).length) return undefined;
  if (!context) return "Wireless Report requires a deterministic decision ID.";
  q.activeAssetId = wirelessId; q.wireless = options; q.decisionId = context.createId();
  const ids = Object.keys(options.recipientClues);
  state.pendingDecision = {id:q.decisionId,kind:"encounter_choice",playerId:q.playerId,visibility:"owner",prompt:"Choose another investigator for Wireless Report, or skip transfer.",optionIds:ids,optionLabels:Object.fromEntries(ids.map(id=>[id,state.players.find(p=>p.id===id)!.investigatorId!])),minSelections:0,maxSelections:1,continuation:"wireless_recipient"};
  return undefined;
}
/** Returns false when selecting a recipient opens the amount choice. */
export function finishWireless(state: GameState, selected: readonly string[], context: EngineContext | undefined, events: GameEvent[]): boolean {
  const q = state.privateState.purchaseGain!, bound = q.wireless!, d = state.pendingDecision!;
  if (d.continuation === "wireless_recipient" && selected.length) {
    bound.recipientId = selected[0]!; q.decisionId = context!.createId();
    const ids = amounts(bound.heldClueIds.length);
    state.pendingDecision = {id:q.decisionId,kind:"encounter_choice",playerId:q.playerId,visibility:"owner",prompt:"Choose how many Clues to give with Wireless Report.",optionIds:ids,optionLabels:Object.fromEntries(ids.map(id=>[id,`Give ${id} Clue${id==="1"?"":"s"}`])),minSelections:0,maxSelections:1,continuation:"wireless_amount"};
    return false;
  }
  if (selected.length) {
    const amount = Number(selected[0]), owner = state.players.find(p=>p.id===q.playerId)!, recipient = state.players.find(p=>p.id===bound.recipientId)!;
    transferHeldClues(state, owner.id, recipient.id, amount);
    owner.clues -= amount; recipient.clues += amount;
    events.push({type:"CLUES_GIVEN",playerId:owner.id,recipientPlayerId:recipient.id,amount,sourceAssetId:wirelessId});
  }
  state.assetDiscardIds.push(wirelessId); events.push({type:"ASSET_DISCARDED",playerId:q.playerId,assetId:wirelessId,reason:"on_gain_effect"});
  q.activeAssetId = undefined; q.decisionId = undefined; q.wireless = undefined; state.pendingDecision = undefined;
  return true;
}
