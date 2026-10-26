import { describe, expect, it } from "vitest";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import { advanceMythosIcon, createLobby, createDeterministicEngineContext, drawMythosCard, executeCommand, projectPublicState, projectStateForPlayer, resolveMythosReckoning, type GameContent, type GameState } from "../src/index.js";

const green = "mythos_green_10";
const yellow = "mythos_yellow_01";
const content: GameContent = {
  mythosCards: baseGameMythosCards, assets: [], investigators: {}, mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  ancientOnes: { azathoth: { startingDoom: 15, mythosDeck: [], greenOmenTokens: 1, reckoningEffectIds: [] } },
  conditions: [{ id: "condition_blessed_01", kind: "blessed" }],
  map: { adjacentLocationIds: {}, routes: [], locationTypes: {} },
};
const context = () => createDeterministicEngineContext({});
function fixture(): GameState {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, { phase: "mythos", ancientOneId: "azathoth", leadInvestigatorId: "host", activePlayerId: "host", currentMythosCardId: green, currentMythosIconIndex: 3 });
  s.privateState.deckOrderById.mythos = [yellow];
  return s;
}
function activated(): GameState {
  const r = executeCommand(fixture(), "host", { type: "ADVANCE_MYTHOS" }, content, context());
  expect(r.ok).toBe(true); if (!r.ok) throw new Error(r.error.message); return r.state;
}
function reckoning(): GameState {
  const s: GameState = JSON.parse(JSON.stringify(activated()));
  Object.assign(s, { replacementWindow: false, currentMythosCardId: yellow, currentMythosIconIndex: 1 });
  s.privateState.deckOrderById.mythos = [];
  return s;
}
describe("Strange Sightings physical Ongoing lifecycle", () => {
  it("activates after icons and retains the source through replacement timing and JSON", () => {
    const before = fixture(); const snapshot = structuredClone(before);
    const s = activated();
    expect(s.ongoingMythosCardIds).toEqual([green]); expect(s.mythosDiscardIds ?? []).toEqual([]);
    expect(s.currentMythosCardId).toBeUndefined(); expect(s.replacementWindow).toBe(true);
    expect(JSON.parse(JSON.stringify(s)).ongoingMythosCardIds).toEqual([green]);
    expect(before).toEqual(snapshot);
  });
  it("rejects a non-Lead and an invalid completed-icon cursor", () => {
    expect(executeCommand(fixture(), "guest", { type: "ADVANCE_MYTHOS" }, content, context()).ok).toBe(false);
    const s = fixture(); s.currentMythosIconIndex = 4;
    expect(advanceMythosIcon(s, content, context()).ok).toBe(false);
  });
  it.each(["pendingDecision", "activeTest", "pendingDefeat"] as const)("does not activate during %s", field => {
    const s = fixture(); Object.assign(s, { [field]: {} }); const before = structuredClone(s);
    expect(advanceMythosIcon(s, content, context()).ok).toBe(false); expect(s).toEqual(before);
  });
  it.each(["host", "guest"])("blocks %s Rest atomically without spending/recovery/choices", playerId => {
    const s = activated(); Object.assign(s, { phase: "action", replacementWindow: false, activePlayerId: playerId, actionsRemaining: 2 });
    s.players.forEach(p => Object.assign(p, { health: 2, maxHealth: 7, sanity: 2, maxSanity: 7 }));
    const before = structuredClone(s);
    expect(executeCommand(s, playerId, { type: "REST" }, content, context())).toMatchObject({ ok: false, error: { code: "REST_BLOCKED_BY_MYTHOS" } });
    expect(s).toEqual(before);
  });
  it("discards at Mythos Reckoning before Condition rolls, keeps current yellow and cursor", () => {
    const s = reckoning(); s.players[0]!.conditionIds = ["condition_blessed_01"];
    s.privateState.tokenPoolById["condition:blessed"] = [];
    const r = resolveMythosReckoning(s, content, createDeterministicEngineContext({ dice: [1] }));
    expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.state).toMatchObject({ ongoingMythosCardIds: [], mythosDiscardIds: [green], currentMythosCardId: yellow, currentMythosIconIndex: 2 });
    expect(r.state.players[0]!.conditionIds).toEqual([]);
    expect(r.events.findIndex(e => e.type === "MYTHOS_CARD_DISCARDED")).toBeLessThan(r.events.findIndex(e => e.type === "CONDITION_RECKONING_ROLLED"));
    expect(s.ongoingMythosCardIds).toEqual([green]);
    expect(resolveMythosReckoning(r.state, content, context()).ok).toBe(false);
    const restored: GameState = JSON.parse(JSON.stringify(r.state));
    Object.assign(restored, { phase: "action", activePlayerId: "host", actionsRemaining: 2 });
    expect(executeCommand(restored, "host", { type: "REST" }, content, context()).ok).toBe(true);
  });
  it("preflights unsupported possessions before disposal or RNG", () => {
    const s = reckoning(); s.players[1]!.assetIds = ["unknown"];
    const before = structuredClone(s);
    expect(resolveMythosReckoning(s, content, context()).ok).toBe(false); expect(s).toEqual(before);
  });
  it.each(["duplicate", "unknown", "in-deck", "in-discard", "in-current"])("rejects malformed source %s atomically", kind => {
    const s = reckoning();
    if (kind === "duplicate") s.ongoingMythosCardIds = [green, green];
    if (kind === "unknown") s.ongoingMythosCardIds = ["mythos_green_09"];
    if (kind === "in-deck") s.privateState.deckOrderById.mythos = [green];
    if (kind === "in-discard") s.mythosDiscardIds = [green];
    if (kind === "in-current") s.currentMythosCardId = green;
    const before = structuredClone(s);
    expect(advanceMythosIcon(s, content, context()).ok).toBe(false); expect(s).toEqual(before);
  });
  it("rejects contradictory canonical content", () => {
    const wrong: GameContent = { ...content, mythosCards: content.mythosCards!.map(c => c.id === green ? { ...c, kind: "event" } : c) };
    expect(advanceMythosIcon(fixture(), wrong, context()).ok).toBe(false);
  });
  it("does not activate before the final printed icon or trigger its corner Reckoning", () => {
    const s = fixture(); s.currentMythosIconIndex = 2;
    const r = advanceMythosIcon(s, content, context());
    expect(r.ok).toBe(false); // No physical Clue/reference setup: icon cannot be skipped.
    expect(s.ongoingMythosCardIds).toBeUndefined();
    const live = activated(); live.currentMythosCardId = green; live.currentMythosIconIndex = 1;
    expect(resolveMythosReckoning(live, content, context()).ok).toBe(false);
    expect(live.ongoingMythosCardIds).toEqual([green]);
  });
  it("finishes an Event into physical discard once while retaining a different Ongoing source", () => {
    const s = fixture(); s.currentMythosCardId = "mythos_green_04"; s.ongoingMythosCardIds = [green];
    s.privateState.tokenPoolById["condition:blessed"] = ["condition_blessed_01"];
    const r = advanceMythosIcon(s, content, createDeterministicEngineContext({ tokenIndexes: [0] }));
    expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.state.mythosDiscardIds).toEqual(["mythos_green_04"]);
    expect(r.state.ongoingMythosCardIds).toEqual([green]);
    expect(r.state.currentMythosCardId).toBeUndefined();
    expect(advanceMythosIcon(r.state, content, context()).ok).toBe(false);
  });
  it("never recycles the discarded source on exhaustion", () => {
    const s = reckoning(); s.ongoingMythosCardIds = []; s.mythosDiscardIds = [green];
    s.currentMythosCardId = undefined;
    expect(drawMythosCard(s, content, context())).toMatchObject({ ok: true, state: { gameResult: "investigators_lose", mythosDiscardIds: [green] } });
  });
  it("isolates public source/discard snapshots without revealing the staged deck", () => {
    const s = activated(); s.mythosDiscardIds = ["mythos_green_04"];
    for (const view of [projectPublicState(s), projectStateForPlayer(s, "host")]) {
      expect(view.ongoingMythosCardIds).toEqual([green]); expect(JSON.stringify(view)).not.toContain(yellow);
      view.ongoingMythosCardIds!.pop(); view.mythosDiscardIds!.pop();
    }
    expect(s.ongoingMythosCardIds).toEqual([green]); expect(s.mythosDiscardIds).toEqual(["mythos_green_04"]);
  });
});
