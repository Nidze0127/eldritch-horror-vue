import type { GameEvent } from "@eldritch/protocol";
import type { EngineContext, GameContent, GameState } from "./index.js";
import { encounterItemPossessionIds, encounterItemsAreConserved } from "./encounter-assets.js";
import { artifactSupplyIsValid } from "./artifact-lifecycle.js";
import { purchaseSupplyValid } from "./sanctuary-gain.js";

export const deliveryId = "asset_delivery_service";
export interface DeliveryCheckpoint {
  itemIds: string[];
  recipientIds: string[];
  recipientId?: string;
}
export function exactDelivery(content: GameContent): boolean {
  const cards = content.assets.filter(card => card.id === deliveryId), card = cards[0];
  return cards.length === 1 && card?.value === 1 && card.traits?.length === 2
    && card.traits.includes("service") && card.traits.includes("teamwork")
    && card.engineEffects.length === 1 && card.engineEffects[0]?.type === "on_gain_give_items_and_discard"
    && Object.keys(card.engineEffects[0]).length === 1;
}
/** Giving is a holding transfer, never a deck gain or a new use of the card. */
export function deliveryOptions(state: GameState, content: GameContent, playerId: string): DeliveryCheckpoint | undefined {
  const owner = state.players.find(p => p.id === playerId);
  if (!owner || owner.defeated || owner.eliminated || !exactDelivery(content)
    || owner.assetIds.some(id => content.assets.filter(card => card.id === id).length !== 1)
    || (owner.artifactIds?.length && (!artifactSupplyIsValid(state, content) || owner.artifactIds.some(id => content.artifacts?.filter(card => card.id === id).length !== 1)))
    || !encounterItemsAreConserved(state, owner, content)) return undefined;
  return { itemIds: encounterItemPossessionIds(owner, content), recipientIds: state.players.filter(p => p.id !== playerId && p.investigatorId && p.locationId && !p.defeated && !p.eliminated).map(p => p.id) };
}
function same(a: readonly string[] | undefined, b: readonly string[]): boolean {
  return !!a && a.length === b.length && new Set(a).size === a.length && a.every(id => b.includes(id));
}
export function deliveryResumeValid(state: GameState, content: GameContent): boolean {
  const q = state.privateState.purchaseGain, d = state.pendingDecision, bound = q?.delivery;
  if (!q || !d || !bound || q.activeAssetId !== deliveryId || q.playerId !== state.activePlayerId || q.playerId !== d.playerId
    || state.phase !== "action" || q.turnNumber !== state.turnNumber || q.actionsRemaining !== state.actionsRemaining || state.actionsRemaining < 1
    || state.activeTest || state.tradeOffer || state.pendingRest || q.decisionId !== d.id || d.kind !== "encounter_choice" || d.visibility !== "owner" || d.minSelections !== 0
    || !purchaseSupplyValid(state, content, [deliveryId, ...q.remainingAssetIds])) return false;
  const actual = deliveryOptions(state, content, q.playerId);
  if (!actual || !same(bound.itemIds, actual.itemIds) || !same(bound.recipientIds, actual.recipientIds)) return false;
  if (d.continuation === "delivery_recipient") return !bound.recipientId && d.maxSelections === 1 && same(d.optionIds, actual.recipientIds);
  return d.continuation === "delivery_items" && !!bound.recipientId && actual.recipientIds.includes(bound.recipientId)
    && d.maxSelections === actual.itemIds.length && same(d.optionIds, actual.itemIds);
}
export function advanceDelivery(state: GameState, content: GameContent, context: EngineContext | undefined): string | undefined {
  const q = state.privateState.purchaseGain!, options = deliveryOptions(state, content, q.playerId);
  if (!options) return "Delivery Service possessions or printed source are inconsistent.";
  if (!options.itemIds.length || !options.recipientIds.length) return undefined;
  if (!context) return "Delivery Service requires a deterministic decision ID.";
  q.activeAssetId = deliveryId; q.delivery = options; q.decisionId = context.createId();
  state.pendingDecision = { id:q.decisionId,kind:"encounter_choice",playerId:q.playerId,visibility:"owner",prompt:"Choose another investigator for Delivery Service, or skip delivery.",optionIds:options.recipientIds,optionLabels:Object.fromEntries(options.recipientIds.map(id=>[id,state.players.find(p=>p.id===id)!.investigatorId!])),minSelections:0,maxSelections:1,continuation:"delivery_recipient" };
  return undefined;
}
/** Returns false when a recipient selection opens the second decision. */
export function finishDelivery(state: GameState, selected: readonly string[], context: EngineContext | undefined, events: GameEvent[]): boolean {
  const q = state.privateState.purchaseGain!, bound = q.delivery!, d = state.pendingDecision!;
  if (d.continuation === "delivery_recipient" && selected.length) {
    if (!context) return false;
    bound.recipientId = selected[0]!; q.decisionId = context.createId();
    state.pendingDecision = {id:q.decisionId,kind:"encounter_choice",playerId:q.playerId,visibility:"owner",prompt:"Choose any number of Item possessions to give, then confirm delivery.",optionIds:[...bound.itemIds],optionLabels:Object.fromEntries(bound.itemIds.map(id=>[id,id.replace(/^(asset|artifact)_/,"").replaceAll("_"," ")])),minSelections:0,maxSelections:bound.itemIds.length,continuation:"delivery_items"};
    return false;
  }
  if (selected.length) {
    const owner = state.players.find(p=>p.id===q.playerId)!, recipient = state.players.find(p=>p.id===bound.recipientId)!;
    for (const id of selected) {
      if (owner.assetIds.includes(id)) { owner.assetIds = owner.assetIds.filter(card=>card!==id); recipient.assetIds.push(id); }
      else { owner.artifactIds = owner.artifactIds!.filter(card=>card!==id); (recipient.artifactIds ??= []).push(id); }
    }
    events.push({type:"ITEMS_GIVEN",playerId:q.playerId,recipientPlayerId:recipient.id,possessionIds:[...selected],sourceAssetId:deliveryId});
  }
  state.assetDiscardIds.push(deliveryId); events.push({type:"ASSET_DISCARDED",playerId:q.playerId,assetId:deliveryId,reason:"on_gain_effect"});
  q.activeAssetId = undefined; q.decisionId = undefined; q.delivery = undefined; state.pendingDecision = undefined;
  return true;
}
