import { expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { createLobby, createDeterministicEngineContext, executeCommand, type GameContent, type GameState } from "../src/index.js";

const ritual = "asset_silver_twilight_ritual";
const content: GameContent = {
  assets: baseGameAssets, investigators: { akachi_onyele: { startingLocationId: "arkham", health: 5, sanity: 7, skills: { influence: 3 }, startingAssetIds: [] } },
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city" } }, mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
};
function fixture() {
  const s = createLobby(["host", "guest"]); s.phase = "action"; s.activePlayerId = "host"; s.actionsRemaining = 2; s.doom = 12; s.ancientOneId = "cthulhu";
  Object.assign(s.players[0]!, { investigatorId: "akachi_onyele", locationId: "arkham", health: 3, maxHealth: 5, sanity: 4, maxSanity: 7, clues: 0 });
  s.reserveAssetIds = [ritual, "asset_whiskey", "asset_bandages", "asset_axe"];
  s.privateState.deckOrderById.assets = baseGameAssets.filter(a => !s.reserveAssetIds.includes(a.id)).map(a => a.id);
  return s;
}
function offer(s = fixture()) {
  const r = executeCommand(s, "host", { type: "ACQUIRE_ASSETS" }, content, createDeterministicEngineContext({ dice: [6, 6, 6], ids: ["test", "buy"] }));
  if (!r.ok) throw new Error(r.error.message); return r.state;
}
function buy(s: GameState, who = "host", selected = [ritual], context = createDeterministicEngineContext({ shuffleIndexes: Array<number>(40).fill(0), ids: ["discard"] })) {
  return executeCommand(s, who, { type: "RESOLVE_DECISION", decisionId: "buy", selectedOptionIds: selected }, content, context);
}
it("has the exact printed canonical immediate effect", () => {
  expect(baseGameAssets.find(a => a.id === ritual)!.engineEffects).toEqual([{ type: "on_gain_retreat_doom_and_discard", amount: 1 }]);
});
it.each([1, 12, 19, 20])("retreats Doom%s and discards once after restored purchase", doom => {
  const s = fixture(); s.doom = doom; const paused = JSON.parse(JSON.stringify(offer(s))) as GameState; const before = structuredClone(paused);
  const r = buy(paused); expect(r.ok).toBe(true); if (!r.ok) return;
  expect(paused).toEqual(before); expect(r.state.doom).toBe(Math.min(20, doom + 1));
  expect(r.state.players[0]).toMatchObject({ health: 3, sanity: 4, assetIds: [] }); expect(r.state.assetDiscardIds).toContain(ritual);
  expect(r.events.filter(e => e.type === "DOOM_RETREATED")).toEqual(doom === 20 ? [] : [{ type: "DOOM_RETREATED", amount: 1, doom: doom + 1 }]);
  expect(r.events).toContainEqual({ type: "ASSET_DISCARDED", playerId: "host", assetId: ritual, reason: "on_gain_effect" });
  expect(r.state.actionsRemaining).toBe(1); expect(r.state.performedActions).toEqual(["acquire_assets"]); expect(r.state.reserveAssetIds).toHaveLength(4);
  expect(buy(r.state)).toMatchObject({ ok: false, error: { code: "NO_PENDING_DECISION" } });
});
it.each([undefined, 0, 21, 2.5, NaN])("rejects invalid Doom%s atomically", doom => {
  const s = offer(); s.doom = doom; const before = structuredClone(s); expect(buy(s)).toMatchObject({ ok: false }); expect(s).toEqual(before);
});
it("rejects awakened Ritual acquisition", () => { const s = offer(); s.awakened = true; expect(buy(s)).toMatchObject({ ok: false }); });
it("keeps purchase owner-only and rejects injected selection", () => {
  const s = offer(); expect(buy(s, "guest")).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
  expect(buy(s, "host", ["asset_private_care"])).toMatchObject({ ok: false, error: { code: "INVALID_DECISION_SELECTION" } });
});
it("recycles the physical immediate discard when the deck is empty", () => {
  const s = offer(); s.privateState.deckOrderById.assets = []; s.assetDiscardIds = ["asset_private_care"];
  const r = buy(s); expect(r.ok).toBe(true); if (!r.ok) return;
  expect(r.state.assetDiscardIds).toEqual([]); expect(r.state.reserveAssetIds).toHaveLength(4);
  expect([...r.state.privateState.deckOrderById.assets!, ...r.state.reserveAssetIds.slice(3)].sort()).toEqual([ritual, "asset_private_care"].sort());
});
it("rejects invalid recycle shuffle atomically", () => {
  const s = offer(); s.privateState.deckOrderById.assets = []; const before = structuredClone(s);
  const r = buy(s, "host", [ritual], { ...createDeterministicEngineContext({}), shuffle: () => [] });
  expect(r).toMatchObject({ ok: false }); expect(s).toEqual(before);
});
it("does not trigger Ritual on Reserve refill or a buy-nothing discard", () => {
  const s = fixture(); s.reserveAssetIds = ["asset_whiskey", "asset_bandages", "asset_axe", "asset_holy_water"]; s.privateState.deckOrderById.assets = [ritual];
  const r = buy(offer(s), "host", ["asset_whiskey"]); expect(r.ok && r.state.doom).toBe(12); expect(r.ok && r.state.reserveAssetIds).toContain(ritual);
  const p = buy(offer(), "host", []); if (!p.ok) throw new Error(p.error.message);
  const d = executeCommand(p.state, "host", { type: "RESOLVE_DECISION", decisionId: p.state.pendingDecision!.id, selectedOptionIds: [ritual] }, content);
  expect(d.ok && d.state.doom).toBe(12);
});
