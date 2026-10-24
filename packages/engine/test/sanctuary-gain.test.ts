import { expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameConditions } from "../../content/src/conditions.js";
import { createLobby, createDeterministicEngineContext, executeCommand, projectStateForPlayer, type GameContent, type GameState } from "../src/index.js";
const sanctuary = "asset_sanctuary";
const content: GameContent = { assets: baseGameAssets, conditions: baseGameConditions,
  investigators: { akachi_onyele: { startingLocationId: "arkham", health: 5, sanity: 7, skills: { influence: 3 }, startingAssetIds: [] } },
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city" } }, mysteryIdsByAncientOne: {}, mysteryTargetsById: {} };
const context = () => ({ ...createDeterministicEngineContext({ dice: [6,6,6], tokenIndexes: [0], ids: ["test", "buy", "sanctuary-choice"] }), shuffle: <T>(items: readonly T[]) => [...items].reverse() });
function fixture(conditionIds = ["condition_debt_01"]) {
  const s = createLobby(["host", "guest"]); s.phase = "action"; s.activePlayerId = "host"; s.actionsRemaining = 2; s.ancientOneId = "cthulhu"; s.doom = 12;
  Object.assign(s.players[0]!, { investigatorId: "akachi_onyele", locationId: "arkham", health: 3, maxHealth: 5, sanity: 4, maxSanity: 7, conditionIds });
  s.reserveAssetIds = [sanctuary, "asset_whiskey", "asset_private_care", "asset_silver_twilight_ritual"];
  s.privateState.deckOrderById.assets = baseGameAssets.filter(a => !s.reserveAssetIds.includes(a.id)).map(a => a.id);
  for (const c of baseGameConditions) if (!conditionIds.includes(c.id)) (s.privateState.tokenPoolById[`condition:${c.kind}`] ??= []).push(c.id);
  return s;
}
function resolve(s: GameState, selections: string[], who = "host", ctx = context(), catalog = content) {
  return executeCommand(s, who, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: selections }, catalog, ctx);
}
function purchase(s = fixture(), selections = [sanctuary]) {
  const ctx = context(); const offered = executeCommand(s, "host", { type: "ACQUIRE_ASSETS" }, content, ctx);
  if (!offered.ok) throw new Error(offered.error.message);
  const r = resolve(offered.state, selections, "host", ctx); if (!r.ok) throw new Error(r.error.message); return r;
}
it("transcribes the complete printed descriptor", () => expect(baseGameAssets.find(a => a.id === sanctuary)!.engineEffects).toEqual([{type: "on_gain_discard_condition_and_discard"}]));
it.each(baseGameConditions.filter(c => c.copy === 1 && c.kind !== "detained").map(c => [c.kind, c.id]))("discards %s without flipping its private reverse", (kind, id) => {
  const p = purchase(fixture([id!])); expect(p.state.pendingDecision?.optionIds).toEqual([`condition_${kind}`]);
  expect(p.state.actionsRemaining).toBe(2); const restored = JSON.parse(JSON.stringify(p.state)) as GameState;
  const before = structuredClone(restored); const r = resolve(restored, [`condition_${kind}`]); expect(r.ok).toBe(true); if (!r.ok) return;
  expect(restored).toEqual(before); expect(r.state.players[0]!.conditionIds).toEqual([]); expect(r.state.privateState.tokenPoolById[`condition:${kind}`]).toContain(id);
  expect(r.state.assetDiscardIds).toContain(sanctuary); expect(r.state.players[0]!.assetIds).not.toContain(sanctuary); expect(r.state.actionsRemaining).toBe(1);
  expect(r.events.filter(e => e.type === "CONDITION_DISCARDED")).toEqual([{type: "CONDITION_DISCARDED", playerId: "host", conditionId: `condition_${kind}`}]);
  expect(executeCommand(r.state, "host", {type:"RESOLVE_DECISION", decisionId: p.state.pendingDecision!.id, selectedOptionIds:[]}, content, context()).ok).toBe(false);
});
it("declines and still discards Sanctuary", () => { const p = purchase(); expect(p.state.pendingDecision).toBeDefined(); const r = resolve(p.state, []); expect(r.ok).toBe(true); if (!r.ok) return; expect(r.state.players[0]!.conditionIds).toEqual(["condition_debt_01"]); expect(r.state.assetDiscardIds).toContain(sanctuary); });
it("skips empty choice and completes once", () => { const p = purchase(fixture([])); expect(p.state.pendingDecision).toBeUndefined(); expect(p.state.assetDiscardIds).toContain(sanctuary); expect(p.state.actionsRemaining).toBe(1); });
it("can discard the Debt just gained through Bank Loan", () => { const p = purchase(fixture([]), ["bank-loan", sanctuary]); expect(p.state.pendingDecision?.optionIds).toEqual(["condition_debt"]); const r = resolve(p.state, ["condition_debt"]); expect(r.ok).toBe(true); if (r.ok) expect(r.state.players[0]!.conditionIds).toEqual([]); });
it("preserves selected gain order, paid action and later immediate effects", () => {
  const p = purchase(fixture(), ["asset_whiskey", sanctuary]); expect(p.state.players[0]!.assetIds).toEqual(["asset_whiskey"]); expect(p.state.actionsRemaining).toBe(2);
  const r = resolve(p.state, []); expect(r.ok).toBe(true); if (r.ok) { expect(r.state.players[0]!.assetIds).toEqual(["asset_whiskey"]); expect(r.state.actionsRemaining).toBe(1); expect(r.events.some(e => e.type === "ASSET_GAINED")).toBe(false); }
  const q = purchase(fixture(), [sanctuary, "asset_whiskey"]); expect(q.state.players[0]!.assetIds).toEqual([]); const t = resolve(q.state, []); expect(t.ok).toBe(true); if(t.ok) expect(t.state.players[0]!.assetIds).toEqual(["asset_whiskey"]);
});
it("keeps private condition copies out of projections and rejects guest/injection", () => {
  const p = purchase(); expect(p.state.pendingDecision).toBeDefined(); const owner = JSON.stringify(projectStateForPlayer(p.state,"host")); expect(owner).not.toContain("condition_debt_01"); expect(owner).not.toContain("purchaseGain");
  expect(JSON.stringify(projectStateForPlayer(p.state,"guest"))).not.toContain("condition_debt_01"); expect(resolve(p.state, [], "guest")).toMatchObject({ok:false,error:{code:"NOT_DECISION_OWNER"}});
  expect(resolve(p.state,["condition_debt_01"]).ok).toBe(false);
});
it.each([true,false])("rejects corrupted source/condition/supply on accept=%s", accept => {
  const corruptions: ((s: GameState)=>void)[] = [s=>s.players[1]!.assetIds.push(sanctuary), s=>s.privateState.deckOrderById.assets!.push(sanctuary), s=>s.players[1]!.conditionIds=["condition_debt_01"], s=>s.privateState.tokenPoolById["condition:debt"]!.push("condition_debt_01"), s=>s.players[0]!.conditionIds=["condition_debt_02"], s=>s.turnNumber++, s=>s.phase="encounter", s=>s.activePlayerId="guest"];
  for (const corrupt of corruptions) { const p=purchase(); expect(p.state.pendingDecision).toBeDefined(); corrupt(p.state); const before=structuredClone(p.state); expect(resolve(p.state,accept?["condition_debt"]:[]).ok).toBe(false); expect(p.state).toEqual(before); }
});
it("rejects changed executable descriptor even on decline", () => {const p=purchase(); expect(p.state.pendingDecision).toBeDefined(); const c={...content,assets:content.assets.map(a=>a.id===sanctuary?{...a,engineEffects:[]}:a)}; expect(resolve(p.state,[],"host",context(),c).ok).toBe(false);});
it("recycles only after Sanctuary is resolved and refills Reserve",()=>{
  const s=fixture(); s.players[1]!.assetIds=s.privateState.deckOrderById.assets!.splice(0); const p=purchase(s); expect(p.state.reserveAssetIds).toHaveLength(3);
  const r=resolve(p.state,[]); expect(r.ok).toBe(true); if(r.ok){expect(r.state.reserveAssetIds).toHaveLength(4);expect(r.state.reserveAssetIds).toContain(sanctuary);expect(r.state.actionsRemaining).toBe(1);}
});
it("rolls back the entire resume on invalid recycle",()=>{const s=fixture(); s.players[1]!.assetIds=s.privateState.deckOrderById.assets!.splice(0); const p=purchase(s); expect(p.state.pendingDecision).toBeDefined(); const before=structuredClone(p.state); expect(resolve(p.state,[],"host",{...context(),shuffle:()=>[]}).ok).toBe(false);expect(p.state).toEqual(before);});

it("rejects orphaned paid queues instead of allowing another action",()=>{ const p=purchase(); p.state.pendingDecision=undefined; expect(executeCommand(p.state,"host",{type:"REST"},content,context()).ok).toBe(false); });

it.each(["asset_private_care", "asset_silver_twilight_ritual"])("resumes later %s immediate effect after Sanctuary", id=>{
 const p=purchase(fixture([]),["bank-loan",sanctuary,id]); expect(p.state.pendingDecision?.optionIds).toEqual(["condition_debt"]);
 expect(p.state.players[0]!.health).toBe(3); expect(p.state.doom).toBe(12);
 const r=resolve(p.state,["condition_debt"]); expect(r.ok).toBe(true); if(!r.ok)return;
 expect(r.state.actionsRemaining).toBe(1); expect(r.state.assetDiscardIds).toEqual([sanctuary,id]);
 if(id==="asset_private_care")expect(r.state.players[0]).toMatchObject({health:5,sanity:7});else expect(r.state.doom).toBe(13);
});

it.each(["asset_private_care","asset_silver_twilight_ritual"])("fills all available Reserve slots after sequential immediate %s discards",id=>{
 const s=fixture([]); s.players[1]!.assetIds=s.privateState.deckOrderById.assets!.splice(0);
 const p=purchase(s,["bank-loan",sanctuary,id]);expect(p.state.reserveAssetIds).toHaveLength(2);
 const r=resolve(p.state,["condition_debt"]);expect(r.ok).toBe(true);if(!r.ok)return;
 expect(r.state.reserveAssetIds).toHaveLength(4);expect(r.state.reserveAssetIds).toEqual(expect.arrayContaining([sanctuary,id]));expect(r.state.assetDiscardIds).toEqual([]);
});

it("rolls back a failure in the second refill recycle after a resumed multi-purchase",()=>{
 const s=fixture([]); s.players[1]!.assetIds=s.privateState.deckOrderById.assets!.splice(0);
 const p=purchase(s,["bank-loan",sanctuary,"asset_private_care"]);const before=structuredClone(p.state);let calls=0;
 const r=resolve(p.state,["condition_debt"],"host",{...context(),shuffle:<T>(ids:readonly T[])=>++calls===2?[]:[...ids]});
 expect(r.ok).toBe(false);expect(p.state).toEqual(before);expect(calls).toBe(2);
});

it("rejects a stale purchase offer whose Sanctuary left Reserve before payment",()=>{
 const s=fixture();const ctx=context();const r=executeCommand(s,"host",{type:"ACQUIRE_ASSETS"},content,ctx);if(!r.ok)throw new Error(r.error.message);
 r.state.reserveAssetIds=r.state.reserveAssetIds.filter(id=>id!==sanctuary);r.state.players[1]!.assetIds.push(sanctuary);const before=structuredClone(r.state);
 expect(resolve(r.state,[sanctuary],"host",ctx).ok).toBe(false);expect(r.state).toEqual(before);
});
