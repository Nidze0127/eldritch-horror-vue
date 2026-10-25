import type { GameEvent, LocationId } from "@eldritch/protocol";
import type { EngineContext, GameContent, GameState } from "./index.js";
import { purchaseSupplyValid } from "./sanctuary-gain.js";

export const charterId = "asset_charter_flight";
export interface CharterCheckpoint {
  originId: LocationId;
  path: LocationId[];
  conditionIds: string[];
  delayed: boolean;
}
export function exactCharter(content: GameContent): boolean {
  const cards = content.assets.filter(a => a.id === charterId), card = cards[0];
  return cards.length === 1 && card?.value === 1 && card.traits?.length === 1 && card.traits[0] === "service"
    && card.engineEffects.length === 1 && card.engineEffects[0]?.type === "on_gain_move_and_discard"
    && card.engineEffects[0].amount === 2 && Object.keys(card.engineEffects[0]).length === 2;
}
function neighbors(content: GameContent, id: LocationId): LocationId[] {
  return [...new Set(content.map.routes.flatMap(r => r.source === id ? [r.target] : r.target === id ? [r.source] : []))]
    .filter(id => !!content.map.locationTypes[id]).sort();
}
export function charterOptions(state: GameState, content: GameContent, playerId: string): CharterCheckpoint | undefined {
  const p = state.players.find(p => p.id === playerId);
  if (!p?.investigatorId || p.defeated || p.eliminated || !p.locationId || !content.map.locationTypes[p.locationId] || !exactCharter(content)
    || p.conditionIds?.some(id => content.conditions?.filter(c => c.id === id).length !== 1)) return undefined;
  return {originId:p.locationId,path:[],conditionIds:[...(p.conditionIds ?? [])],delayed:!!p.delayed};
}
function cannotMove(content: GameContent, ids: readonly string[]): boolean {
  return ids.some(id => content.conditions?.find(c => c.id === id)?.kind === "detained");
}
function same(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id,i) => id === b[i]);
}
export function charterResumeValid(state: GameState, content: GameContent): boolean {
  const q = state.privateState.purchaseGain, d = state.pendingDecision, bound = q?.charter;
  if (!q || !d || !bound || q.activeAssetId !== charterId || q.playerId !== state.activePlayerId || q.playerId !== d.playerId
    || state.phase !== "action" || q.turnNumber !== state.turnNumber || q.actionsRemaining !== state.actionsRemaining || state.actionsRemaining < 1
    || state.activeTest || state.tradeOffer || state.pendingRest || q.decisionId !== d.id || d.kind !== "encounter_choice" || d.visibility !== "owner"
    || d.continuation !== "charter_move" || d.minSelections !== 0 || d.maxSelections !== 1
    || !purchaseSupplyValid(state,content,[charterId,...q.remainingAssetIds])) return false;
  const actual = charterOptions(state,content,q.playerId);
  if (!actual || !Array.isArray(bound.path) || bound.path.length > 1 || !Array.isArray(bound.conditionIds)
    || !same(bound.conditionIds,actual.conditionIds) || bound.delayed !== actual.delayed || cannotMove(content,actual.conditionIds)
    || !content.map.locationTypes[bound.originId]) return false;
  let current = bound.originId;
  for (const id of bound.path) { if (!neighbors(content,current).includes(id)) return false; current = id; }
  return current === actual.originId && same(d.optionIds,neighbors(content,current)) && d.optionIds.length > 0;
}
function offer(state: GameState, content: GameContent, context: EngineContext): void {
  const q = state.privateState.purchaseGain!, bound = q.charter!, current = bound.path.at(-1) ?? bound.originId;
  q.decisionId = context.createId();
  state.pendingDecision = {id:q.decisionId,kind:"encounter_choice",playerId:q.playerId,visibility:"owner",prompt:`Charter Flight: move to an adjacent space (${2-bound.path.length} remaining), or stop.`,optionIds:neighbors(content,current),minSelections:0,maxSelections:1,continuation:"charter_move"};
}
/** Auto-discard is handled by the shared purchase queue when no movement is possible. */
export function advanceCharter(state: GameState, content: GameContent, context: EngineContext | undefined): string | undefined {
  const q = state.privateState.purchaseGain!, bound = charterOptions(state,content,q.playerId);
  if (!bound) return "Charter Flight source or investigator location is inconsistent.";
  if (cannotMove(content,bound.conditionIds) || !neighbors(content,bound.originId).length) return undefined;
  if (!context) return "Charter Flight requires a deterministic decision ID.";
  q.activeAssetId = charterId; q.charter = bound; offer(state,content,context);
  return undefined;
}
/** Returns false while the second optional step is pending. */
export function finishCharter(state: GameState, content: GameContent, selected: readonly string[], context: EngineContext | undefined, events: GameEvent[]): boolean {
  const q = state.privateState.purchaseGain!, bound = q.charter!;
  if (selected.length) {
    const destinationId = selected[0] as LocationId;
    state.players.find(p => p.id === q.playerId)!.locationId = destinationId; bound.path.push(destinationId);
    events.push({type:"INVESTIGATOR_MOVED",playerId:q.playerId,destinationId,sourceAssetId:charterId});
    if (bound.path.length < 2 && neighbors(content,destinationId).length) { offer(state,content,context!); return false; }
  }
  state.assetDiscardIds.push(charterId); events.push({type:"ASSET_DISCARDED",playerId:q.playerId,assetId:charterId,reason:"on_gain_effect"});
  q.activeAssetId = undefined; q.decisionId = undefined; q.charter = undefined; state.pendingDecision = undefined;
  return true;
}
