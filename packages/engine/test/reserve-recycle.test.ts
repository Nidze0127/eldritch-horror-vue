import { expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameConditions } from "../../content/src/conditions.js";
import { createLobby, createDeterministicEngineContext, executeCommand, type GameContent, type GameState } from "../src/index.js";

const content: GameContent = { assets: baseGameAssets, investigators: {}, mysteryIdsByAncientOne: {}, mysteryTargetsById: {}, map: { adjacentLocationIds: {}, routes: [], locationTypes: {} } };
const reserve = ["asset_whiskey", "asset_bandages", "asset_axe", "asset_holy_water"];
const top = "asset_arcane_manuscripts", discarded = "asset_private_care";
const ctx = () => ({ ...createDeterministicEngineContext({ ids: ["discard"] }), shuffle: <T>(ids: readonly T[]) => [...ids].reverse() });
function fixture(deck = [top], discard = [discarded]): GameState {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, { phase: "action", activePlayerId: "host", actionsRemaining: 2 });
  s.reserveAssetIds = [...reserve]; s.assetDiscardIds = [...discard]; s.privateState.deckOrderById.assets = [...deck];
  s.players[1]!.assetIds = baseGameAssets.map(a => a.id).filter(id => ![...reserve, ...deck, ...discard].includes(id));
  s.pendingDecision = { id: "buy", kind: "select_acquired_cards", playerId: "host", visibility: "owner", prompt: "Buy", optionIds: [...reserve], minSelections: 0, maxSelections: 4, selectionBudget: 20, continuation: "acquire_assets_purchase" };
  return s;
}
function resolve(s: GameState, ids = [reserve[0]!], context = ctx(), owner = "host") {
  return executeCommand(s, owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, context);
}
function physical(s: GameState) { return [...s.reserveAssetIds, ...s.assetDiscardIds, ...s.privateState.deckOrderById.assets!, ...s.players.flatMap(p => p.assetIds)].sort(); }
it("immediately recycles after the last draw even when Reserve is full", () => {
  const s = fixture(), before = structuredClone(s); const r = resolve(s);
  expect(r.ok).toBe(true); if (!r.ok) return;
  expect(r.state.reserveAssetIds).toEqual([...reserve.slice(1), top]);
  expect(r.state.privateState.deckOrderById.assets).toEqual([discarded]); expect(r.state.assetDiscardIds).toEqual([]);
  expect(r.state.players[0]!.assetIds).toEqual([reserve[0]]); expect(r.state.players[0]!.health).toBeUndefined();
  expect(r.state.actionsRemaining).toBe(1); expect(physical(r.state)).toEqual(physical(s)); expect(s).toEqual(before);
});
it.each(["empty", "crossing"])("fills multiple gaps across %s deck and discard", mode => {
  const s = fixture(mode === "empty" ? [] : [top], mode === "empty" ? [top, discarded] : [discarded]);
  const r = resolve(JSON.parse(JSON.stringify(s)), reserve.slice(0, 2)); expect(r.ok).toBe(true); if (!r.ok) return;
  expect(r.state.reserveAssetIds).toEqual([...reserve.slice(2), ...(mode === "empty" ? [discarded, top] : [top, discarded])]);
  expect(r.state.assetDiscardIds).toEqual([]); expect(physical(r.state)).toEqual(physical(s));
});
it("recycles a buy-nothing Reserve discard and restores four cards", () => {
  const s = fixture([], []), offer = resolve(s, []); expect(offer.ok).toBe(true); if (!offer.ok) return;
  const restored: GameState = JSON.parse(JSON.stringify(offer.state)); const r = resolve(restored, [reserve[0]!]);
  expect(r.ok).toBe(true); if (!r.ok) return;
  expect(r.state.reserveAssetIds).toEqual([...reserve.slice(1), reserve[0]]);
  expect(r.state.assetDiscardIds).toEqual([]); expect(r.state.actionsRemaining).toBe(1); expect(physical(r.state)).toEqual(physical(s));
  expect(executeCommand(r.state, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, ctx()).ok).toBe(false);
});
it("leaves a short Reserve only when both deck and discard are exhausted", () => {
  const s = fixture([], []); const r = resolve(s, reserve.slice(0, 2)); expect(r.ok).toBe(true); if (!r.ok) return;
  expect(r.state.reserveAssetIds).toEqual(reserve.slice(2)); expect(physical(r.state)).toEqual(physical(s));
});
it.each(["missing", "invalid"])("rejects %s recycling RNG atomically and permits retry", kind => {
  const s = fixture([top], [discarded, "asset_fine_clothes"]); const before = structuredClone(s);
  const bad = kind === "missing" ? createDeterministicEngineContext({}) : { ...ctx(), shuffle: <T>(_ids: readonly T[]): T[] => [] };
  const r = resolve(s, [reserve[0]!], bad); expect(r).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
  expect(s).toEqual(before); expect(resolve(s).ok).toBe(true);
});
it("rejects another seat before touching the recycled supply", () => {
  const s = fixture(); const before = structuredClone(s); expect(resolve(s, [reserve[0]!], ctx(), "guest").ok).toBe(false); expect(s).toEqual(before);
});
it("recycles immediately after a restored Service completion fills the final gap", () => {
  const sanctuary = "asset_sanctuary", s = fixture([top], []);
  s.pendingDecision = undefined; s.reserveAssetIds[0] = sanctuary;
  s.players[1]!.assetIds = s.players[1]!.assetIds.filter(id => id !== sanctuary); s.players[1]!.assetIds.push(reserve[0]!);
  Object.assign(s.players[0]!, { investigatorId: "akachi_onyele", locationId: "arkham", conditionIds: ["condition_debt_01"] });
  const catalog: GameContent = { ...content, conditions: baseGameConditions, investigators: { akachi_onyele: { startingLocationId: "arkham", health: 5, sanity: 7, skills: { influence: 3 }, startingAssetIds: [] } }, map: { ...content.map, locationTypes: { arkham: "city" } } };
  const context = { ...ctx(), ...createDeterministicEngineContext({ dice: [6,6,6], ids: ["test", "buy", "service"] }) };
  const offered = executeCommand(s, "host", { type: "ACQUIRE_ASSETS" }, catalog, context);
  expect(offered.ok).toBe(true); if (!offered.ok) return;
  const paid = executeCommand(offered.state, "host", { type: "RESOLVE_DECISION", decisionId: "buy", selectedOptionIds: [sanctuary] }, catalog, context);
  expect(paid.ok).toBe(true); if (!paid.ok) return;
  const restored: GameState = JSON.parse(JSON.stringify(paid.state));
  restored.reserveAssetIds = restored.reserveAssetIds.filter(id => id !== top); restored.privateState.deckOrderById.assets = [top];
  const before = structuredClone(restored);
  const r = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: "service", selectedOptionIds: [] }, catalog, ctx());
  expect(r.ok).toBe(true); if (!r.ok) return;
  expect(r.state.reserveAssetIds).toHaveLength(4); expect(r.state.privateState.deckOrderById.assets).toEqual([sanctuary]);
  expect(r.state.assetDiscardIds).toEqual([]); expect(r.state.privateState.purchaseGain).toBeUndefined();
  expect(r.state.actionsRemaining).toBe(1); expect(physical(r.state)).toEqual(physical(s)); expect(restored).toEqual(before);
});
it("recycles after replacing an investigator takes a starting Asset from Reserve", () => {
  const s = fixture(); s.pendingDecision = undefined;
  Object.assign(s, { phase: "mythos", replacementWindow: true }); s.players[0]!.defeated = true;
  const catalog: GameContent = { ...content, investigators: { leo_anderson: { startingLocationId: "arkham", health: 6, sanity: 6, startingClues: 0, startingAssetIds: [reserve[0]!] } } };
  const before = structuredClone(s); const r = executeCommand(s, "host", { type: "REPLACE_INVESTIGATOR", investigatorId: "leo_anderson" }, catalog, ctx());
  expect(r.ok).toBe(true); if (!r.ok) return;
  expect(r.state.reserveAssetIds).toEqual([...reserve.slice(1), top]); expect(r.state.privateState.deckOrderById.assets).toEqual([discarded]);
  expect(r.state.players[0]!.assetIds).toEqual([reserve[0]]); expect(physical(r.state)).toEqual(physical(s)); expect(s).toEqual(before);
});
