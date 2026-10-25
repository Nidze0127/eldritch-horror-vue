import { charterId, advanceCharter, type CharterCheckpoint } from "./charter-gain.js";
import { wirelessId, advanceWireless, type WirelessCheckpoint } from "./wireless-gain.js";
import { deliveryId, advanceDelivery, type DeliveryCheckpoint } from "./delivery-gain.js";
import type { GameEvent } from "@eldritch/protocol";
import type { EngineContext, GameContent, GameState } from "./index.js";
import { publicConditionId } from "./conditions.js";
import { recycleEncounterAssets } from "./encounter-item-rewards.js";

export const sanctuaryId = "asset_sanctuary";
export interface PurchaseGainCheckpoint {
  playerId: string;
  turnNumber: number;
  actionsRemaining: number;
  remainingAssetIds: string[];
  activeAssetId?: string;
  decisionId?: string;
  delivery?: DeliveryCheckpoint;
  wireless?: WirelessCheckpoint;
  charter?: CharterCheckpoint;
  conditionBindings?: Record<string, string>;
}
function exactSanctuary(content: GameContent): boolean {
  const cards = content.assets.filter(a => a.id === sanctuaryId), card = cards[0];
  return cards.length === 1 && card?.value === 2 && card.traits?.length === 1 && card.traits[0] === "service"
    && card.engineEffects.length === 1 && card.engineEffects[0]?.type === "on_gain_discard_condition_and_discard"
    && Object.keys(card.engineEffects[0]).length === 1;
}
/** Pending purchases remain physical cards, outside both holdings and Reserve. */
export function purchaseSupplyValid(state: GameState, content: GameContent, pending: readonly string[]): boolean {
  const catalog = content.assets.map(a => a.id), deck = state.privateState.deckOrderById.assets;
  const physical = [...(deck ?? []), ...state.reserveAssetIds, ...state.assetDiscardIds, ...state.players.flatMap(p => p.assetIds), ...(state.defeatedInvestigators ?? []).flatMap(p => p.assetIds), ...pending];
  return !!deck && new Set(catalog).size === catalog.length && physical.length === catalog.length
    && new Set(physical).size === physical.length && physical.every(id => catalog.includes(id)) && exactSanctuary(content);
}
function conditionBindings(state: GameState, content: GameContent, playerId: string): Record<string,string> | undefined {
  const owner = state.players.find(p => p.id === playerId), result: Record<string,string> = {};
  for (const id of owner?.conditionIds ?? []) {
    const cards = content.conditions?.filter(c => c.id === id);
    if (cards?.length !== 1 || !/^condition_[a-z_]+_\d{2}$/.test(id)) return undefined;
    const front = publicConditionId(id);
    if (front !== `condition_${cards[0]!.kind}` || result[front]) return undefined;
    const physical = [...state.players.flatMap(p => p.conditionIds ?? []), ...Object.entries(state.privateState.tokenPoolById).filter(([key]) => key.startsWith("condition:")).flatMap(([,ids]) => ids)];
    if (physical.filter(candidate => candidate === id).length !== 1) return undefined;
    result[front] = id;
  }
  return result;
}
function refill(state: GameState, context: EngineContext | undefined): boolean {
  while (state.reserveAssetIds.length < 4) {
    if (!state.privateState.deckOrderById.assets!.length && state.assetDiscardIds.length
      && (!context || !recycleEncounterAssets(state, context))) return false;
    const id = state.privateState.deckOrderById.assets!.shift();
    if (!id) break;
    state.reserveAssetIds.push(id);
  }
  return true;
}
/** Validate the immutable paid checkpoint before either accepting or declining. */
export function sanctuaryResumeValid(state: GameState, content: GameContent): boolean {
  const q = state.privateState.purchaseGain, d = state.pendingDecision;
  if (!q || !d || q.activeAssetId !== sanctuaryId || q.playerId !== state.activePlayerId || q.playerId !== d.playerId
    || state.phase !== "action" || q.turnNumber !== state.turnNumber || q.actionsRemaining !== state.actionsRemaining
    || state.actionsRemaining < 1 || q.decisionId !== d.id || d.continuation !== "sanctuary_condition"
    || d.kind !== "encounter_choice" || d.visibility !== "owner" || d.minSelections !== 0 || d.maxSelections !== 1
    || state.players.find(p => p.id === q.playerId)?.defeated || state.players.find(p => p.id === q.playerId)?.eliminated
    || !purchaseSupplyValid(state, content, [q.activeAssetId,...q.remainingAssetIds])) return false;
  const actual = conditionBindings(state, content, q.playerId), bound = q.conditionBindings;
  return !!actual && !!bound && Object.keys(actual).length === Object.keys(bound).length
    && Object.keys(bound).length === d.optionIds.length && d.optionIds.every(front => actual[front] === bound[front] && !!bound[front]);
}
/** Mutates only executeCommand's working copy; failures never publish partial purchases. */
export function advanceSanctuaryPurchase(state: GameState, content: GameContent, context: EngineContext | undefined, events: GameEvent[]): string | undefined {
  const q = state.privateState.purchaseGain!, player = state.players.find(p => p.id === q.playerId)!;
  while (q.remainingAssetIds.length) {
    const id = q.remainingAssetIds.shift()!, asset = content.assets.find(a => a.id === id)!;
    events.push({type:"ASSET_GAINED",playerId:q.playerId,assetId:id,source:"reserve"});
    if (id === charterId) {
      const error = advanceCharter(state, content, context);
      if (error) return error;
      if (state.pendingDecision) return undefined;
    } else if (id === wirelessId) {
      const error = advanceWireless(state, content, context);
      if (error) return error;
      if (state.pendingDecision) return undefined;
    } else if (id === deliveryId) {
      const error = advanceDelivery(state, content, context);
      if (error) return error;
      if (state.pendingDecision) return undefined;
    } else if (id === sanctuaryId) {
      q.activeAssetId = id;
      const bindings = conditionBindings(state,content,q.playerId);
      if (!bindings) return "The held Conditions are inconsistent.";
      if (Object.keys(bindings).length) {
        if (!context) return "Sanctuary requires a deterministic decision ID.";
        q.conditionBindings = bindings; q.decisionId = context.createId();
        state.pendingDecision = {id:q.decisionId,kind:"encounter_choice",playerId:q.playerId,visibility:"owner",prompt:"You may discard one Condition. Then discard Sanctuary.",optionIds:Object.keys(bindings),optionLabels:Object.fromEntries(Object.keys(bindings).map(front=>[front,front.slice(10).replaceAll("_"," ")])),minSelections:0,maxSelections:1,continuation:"sanctuary_condition"};
        return undefined;
      }
      q.activeAssetId = undefined;
    } else if (asset.engineEffects.some(e=>e.type === "on_gain_retreat_doom_and_discard")) {
      if (state.awakened || !state.ancientOneId || !Number.isInteger(state.doom) || state.doom! < 1 || state.doom! > 20) return "Ritual requires a valid unawakened Doom track.";
      if (state.doom! < 20) { state.doom!++; events.push({type:"DOOM_RETREATED",amount:1,doom:state.doom!}); }
    } else if (asset.engineEffects.some(e=>e.type === "on_gain_recover_all_and_discard")) {
      player.health = player.maxHealth ?? player.health ?? 0; player.sanity = player.maxSanity ?? player.sanity ?? 0;
    } else { player.assetIds.push(id); continue; }
    state.assetDiscardIds.push(id); events.push({type:"ASSET_DISCARDED",playerId:q.playerId,assetId:id,reason:"on_gain_effect"});
    if (!state.privateState.deckOrderById.assets!.length && (!context || !recycleEncounterAssets(state,context))) return "Immediate discard recycling requires valid shuffle input.";
  }
  if (!refill(state, context)) return "Reserve refill requires valid Asset shuffle input.";
  events.push({type:"RESERVE_REFILLED",assetIds:[...state.reserveAssetIds]});
  state.privateState.purchaseGain = undefined;
  return undefined;
}
export function finishSanctuaryChoice(state: GameState, content: GameContent, selectedFront: string | undefined, events: GameEvent[]): void {
  const q = state.privateState.purchaseGain!, player = state.players.find(p=>p.id===q.playerId)!;
  if (selectedFront) {
    const id = q.conditionBindings![selectedFront]!, kind = content.conditions!.find(c=>c.id===id)!.kind;
    player.conditionIds = player.conditionIds!.filter(c=>c!==id);
    (state.privateState.tokenPoolById[`condition:${kind}`] ??= []).push(id);
    events.push({type:"CONDITION_DISCARDED",playerId:q.playerId,conditionId:selectedFront});
  }
  state.assetDiscardIds.push(q.activeAssetId!); events.push({type:"ASSET_DISCARDED",playerId:q.playerId,assetId:q.activeAssetId!,reason:"on_gain_effect"});
  q.activeAssetId = undefined; q.decisionId = undefined; q.conditionBindings = undefined; state.pendingDecision = undefined;
}
