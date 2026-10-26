import { describe, expect, it, vi } from "vitest";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import { advanceMythosIcon, createLobby, createDeterministicEngineContext, executeCommand, resolveMythosReckoning, type CommandResult, type GameContent, type GameState } from "../src/index.js";
import { refillAssetReserve } from "../src/reserve.js";
import { gainEncounterItem } from "../src/encounter-item-rewards.js";
import { pendingDecisionSchema } from "@eldritch/protocol";

const bankruptcy = "mythos_green_15", sightings = "mythos_green_10", yellow = "mythos_yellow_01";
const ids = ["a", "b", "c", "d", "e", "f"];
const content: GameContent = {
  mythosCards: baseGameMythosCards, assets: ids.map(id => ({ id, value: 1, traits: ["item"], engineEffects: [] })),
  investigators: {}, mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  ancientOnes: { azathoth: { startingDoom: 15, mythosDeck: [], reckoningEffectIds: [] } },
};
const ctx = () => ({ ...createDeterministicEngineContext({ ids: ["order"] }), shuffle: vi.fn((cards: string[]) => [...cards].reverse()) });
function fixture(): GameState {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, { phase: "mythos", ancientOneId: "azathoth", leadInvestigatorId: "host", activePlayerId: "host", currentMythosCardId: bankruptcy, currentMythosIconIndex: 3 });
  s.reserveAssetIds = ["a", "b"]; s.privateState.deckOrderById.assets = ["c", "d", "e", "f"];
  s.privateState.deckOrderById.mythos = [];
  return s;
}
function ok(r: CommandResult): GameState { expect(r.ok).toBe(true); if (!r.ok) throw Error(r.error.message); return r.state; }
function active(): GameState { return ok(executeCommand(fixture(), "host", { type: "ADVANCE_MYTHOS" }, content, ctx())); }
function reckoning(s = active()): GameState {
  return Object.assign(JSON.parse(JSON.stringify(s)) as GameState, { replacementWindow: false, currentMythosCardId: yellow, currentMythosIconIndex: 1 });
}
function zones(s: GameState) { return [...s.reserveAssetIds, ...s.assetDiscardIds, ...s.privateState.deckOrderById.assets!, ...s.players.flatMap(p => p.assetIds)].sort(); }

describe("Driven to Bankruptcy", () => {
  it("activates exact source after icons, discards Reserve without refill and conserves cards", () => {
    const s = fixture(), before = structuredClone(s), r = ok(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, content, ctx()));
    expect(r.reserveAssetIds).toEqual([]); expect(r.assetDiscardIds).toEqual(["a", "b"]);
    expect(r.ongoingMythosCardIds).toEqual([bankruptcy]); expect(r.replacementWindow).toBe(true);
    expect(r.currentMythosCardId).toBeUndefined(); expect(zones(r)).toEqual(ids); expect(s).toEqual(before);
  });
  it("recycles immediately on entry with empty deck and rolls back an invalid shuffle", () => {
    const s = fixture(); s.privateState.deckOrderById.assets = []; s.assetDiscardIds = ["c", "d", "e", "f"];
    const before = structuredClone(s), bad = { ...ctx(), shuffle: () => [] };
    expect(advanceMythosIcon(s, content, bad).ok).toBe(false); expect(s).toEqual(before);
    const r = ok(advanceMythosIcon(s, content, ctx())); expect(r.assetDiscardIds).toEqual([]);
    expect(r.privateState.deckOrderById.assets).toEqual(["b", "a", "f", "e", "d", "c"]); expect(r.reserveAssetIds).toEqual([]);
  });
  it("keeps shared refill inert, including an empty deck, until the source leaves", () => {
    const s = fixture(); s.currentMythosCardId = undefined; s.ongoingMythosCardIds = [bankruptcy]; s.reserveAssetIds = [];
    s.privateState.deckOrderById.assets = []; s.assetDiscardIds = [...ids]; const c = ctx(), before = structuredClone(s);
    expect(refillAssetReserve(s, c)).toBe(true); expect(s).toEqual(before); expect(c.shuffle).not.toHaveBeenCalled();
  });
  it("allows a restored Reserve Item gain but does not replace its card while blocked", () => {
    const s = fixture(); s.currentMythosCardId = undefined; s.ongoingMythosCardIds = [bankruptcy];
    const r = ok(gainEncounterItem(s, "host", "reserve", content, ctx(), "a"));
    expect(r.reserveAssetIds).toEqual(["b"]); expect(r.privateState.deckOrderById.assets).toEqual(["c", "d", "e", "f"]);
    expect(r.players[0]!.assetIds).toEqual(["a"]); expect(zones(r)).toEqual(ids);
  });
  it("discards itself before placing exactly top four, retains yellow cursor, never repeats", () => {
    const s = reckoning(), r = ok(resolveMythosReckoning(s, content, ctx()));
    expect(r.reserveAssetIds).toEqual(["c", "d", "e", "f"]); expect(r.privateState.deckOrderById.assets).toEqual(["b", "a"]);
    expect(r.ongoingMythosCardIds).toEqual([]); expect(r.mythosDiscardIds).toEqual([bankruptcy]);
    expect(r.currentMythosCardId).toBe(yellow); expect(r.currentMythosIconIndex).toBe(2); expect(zones(r)).toEqual(ids);
    expect(resolveMythosReckoning(r, content, ctx()).ok).toBe(false);
  });
  it("allows an exhausted supply to leave a short Reserve", () => {
    const s = reckoning(); s.privateState.deckOrderById.assets = ["a"]; s.assetDiscardIds = [];
    expect(ok(resolveMythosReckoning(s, content, ctx())).reserveAssetIds).toEqual(["a"]);
  });
  it("rolls back disposal and placement on missing/invalid recycling input", () => {
    const s = reckoning(), before = structuredClone(s);
    expect(resolveMythosReckoning(s, content, { ...ctx(), shuffle: () => [] }).ok).toBe(false); expect(s).toEqual(before);
  });
  for (const first of [bankruptcy, sightings]) it(`restores Lead order choice, resolves ${first} first and finishes Conditions only once`, () => {
    const s = reckoning(); s.ongoingMythosCardIds!.push(sightings);
    const waiting = ok(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, content, ctx()));
    expect(waiting.pendingDecision?.kind).toBe("choose_mythos_reckoning"); expect(waiting.currentMythosIconIndex).toBe(1);
    const restored: GameState = JSON.parse(JSON.stringify(waiting)), decision = restored.pendingDecision!;
    const command = { type: "RESOLVE_DECISION" as const, decisionId: decision.id, selectedOptionIds: [first] };
    expect(executeCommand(restored, "guest", command, content, ctx()).ok).toBe(false);
    const bad = structuredClone(restored); bad.pendingDecision!.optionIds = [first];
    expect(executeCommand(bad, "host", command, content, ctx()).ok).toBe(false);
    const done = ok(executeCommand(restored, "host", command, content, ctx()));
    expect(done.mythosDiscardIds).toEqual([first, first === bankruptcy ? sightings : bankruptcy]);
    expect(done.pendingDecision).toBeUndefined(); expect(done.currentMythosIconIndex).toBe(2);
    expect(done.reserveAssetIds).toEqual(["c", "d", "e", "f"]); expect(zones(done)).toEqual(ids);
    expect(executeCommand(done, "host", command, content, ctx()).ok).toBe(false);
  });
  it("rolls back a restored order choice when later recycling fails", () => {
    const s = reckoning(); s.ongoingMythosCardIds!.push(sightings);
    const waiting = ok(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, content, ctx())), before = structuredClone(waiting);
    const d = waiting.pendingDecision!;
    expect(executeCommand(waiting, "host", { type: "RESOLVE_DECISION", decisionId: d.id, selectedOptionIds: [sightings] }, content, { ...ctx(), shuffle: () => [] }).ok).toBe(false);
    expect(waiting).toEqual(before);
  });
  it("rejects owner/timing/forged source and unsupported Reckoning before RNG", () => {
    expect(executeCommand(fixture(), "guest", { type: "ADVANCE_MYTHOS" }, content, ctx()).ok).toBe(false);
    const c = structuredClone(content); c.mythosCards!.find(card => card.id === bankruptcy)!.kind = "event";
    expect(advanceMythosIcon(fixture(), c, ctx()).ok).toBe(false);
    const s = reckoning(); s.players[0]!.assetIds = ["a"]; const random = ctx();
    expect(resolveMythosReckoning(s, content, random).ok).toBe(false); expect(random.shuffle).not.toHaveBeenCalled();
    const early = fixture(); early.currentMythosIconIndex = 4; expect(advanceMythosIcon(early, content, ctx()).ok).toBe(false);
  });
  for (const loan of [false, true]) it(`finishes empty Reserve Acquire Assets without an empty network decision (loan ${loan})`, () => {
    const s = active(); Object.assign(s, { phase: "action", replacementWindow: false, actionsRemaining: 2 });
    const c = structuredClone(content);
    c.conditions = [{ id: "condition_debt_01", kind: "debt" }];
    s.privateState.tokenPoolById["condition:debt"] = loan ? ["condition_debt_01"] : [];
    s.players[0]!.investigatorId = "trish_scarborough"; s.players[0]!.locationId = "san_francisco";
    c.investigators.trish_scarborough = { startingLocationId: "san_francisco", health: 7, sanity: 5, startingClues: 0, startingAssetIds: [], skills: { lore: 1, influence: 1, observation: 1, strength: 1, will: 1 } };
    c.map = { adjacentLocationIds: {}, routes: [], locationTypes: { san_francisco: "city" } };
    const r = ok(executeCommand(s, "host", { type: "ACQUIRE_ASSETS" }, c, createDeterministicEngineContext({ ids: ["acquire", "buy"], dice: [1] })));
    if (loan) {
      expect(pendingDecisionSchema.safeParse(r.pendingDecision).success).toBe(true);
      expect(r.pendingDecision?.optionIds).toEqual(["bank-loan"]);
      const done = ok(executeCommand(r, "host", { type: "RESOLVE_DECISION", decisionId: r.pendingDecision!.id, selectedOptionIds: [] }, c, ctx()));
      expect(done.pendingDecision).toBeUndefined(); expect(done.actionsRemaining).toBe(1); expect(done.reserveAssetIds).toEqual([]);
    } else { expect(r.pendingDecision).toBeUndefined(); expect(r.actionsRemaining).toBe(1); }
  });
});
