import { describe, expect, it, vi } from "vitest";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import { baseGameConditions } from "../../content/src/conditions.js";
import { createLobby, createDeterministicEngineContext, executeCommand, resolveConditionReckoning, type CommandResult, type GameContent, type GameState } from "../src/index.js";

const detained = "condition_detained_01", blessed = "condition_blessed_01", cursed = "condition_cursed_01";
const content: GameContent = {
  mythosCards: baseGameMythosCards, conditions: baseGameConditions,
  ancientOnes: { azathoth: { startingDoom: 15, mythosDeck: [], reckoningEffectIds: [] } },
  map: { adjacentLocationIds: {}, routes: [], locationTypes: {} }, investigators: {}, assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
};
function fixture(): GameState {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, { phase: "mythos", ancientOneId: "azathoth", leadInvestigatorId: "guest", currentMythosCardId: "mythos_yellow_01", currentMythosIconIndex: 1 });
  s.players[0]!.conditionIds = [detained];
  s.privateState.deckOrderById.mythos = ["mythos_green_02"];
  s.privateState.tokenPoolById["condition:detained"] = ["condition_detained_02", "condition_detained_03"];
  s.privateState.tokenPoolById["condition:blessed"] = [];
  s.privateState.tokenPoolById["condition:cursed"] = [];
  return s;
}
function run(s: GameState, c = content, dice: number[] = []) {
  const context = { ...createDeterministicEngineContext({ dice, ids: ["order"] }) };
  const roll = vi.spyOn(context, "rollDie");
  return { result: executeCommand(s, "guest", { type: "ADVANCE_MYTHOS" }, c, context), roll };
}
function ok(r: CommandResult) { if (!r.ok) throw new Error(r.error.message); return r; }

describe("Detained fronts have no Reckoning trigger", () => {
  for (const copy of ["01", "02", "03"]) it(`preserves physical copy ${copy} and supply without randomness`, () => {
    const s = fixture(), id = `condition_detained_${copy}`;
    s.players[0]!.conditionIds = [id];
    s.privateState.tokenPoolById["condition:detained"] = baseGameConditions.filter(c => c.kind === "detained" && c.id !== id).map(c => c.id);
    const before = structuredClone(s), { result, roll } = run(s), r = ok(result);
    expect(r.state.currentMythosIconIndex).toBe(2); expect(r.events).toEqual([]); expect(roll).not.toHaveBeenCalled();
    expect(r.state.players).toEqual(s.players); expect(r.state.privateState).toEqual(s.privateState); expect(s).toEqual(before);
  });
  for (const kind of [blessed, cursed]) for (const frontFirst of [true, false]) it(`resolves ${kind} once with Detained first=${frontFirst}`, () => {
    const s = fixture(); s.players[0]!.conditionIds = frontFirst ? [detained, kind] : [kind, detained];
    const { result, roll } = run(s, content, [kind === blessed ? 1 : 6]), r = ok(result);
    expect(roll).toHaveBeenCalledTimes(1); expect(r.state.players[0]!.conditionIds).toEqual([detained]);
    expect(r.events.filter(e => e.type === "CONDITION_RECKONING_ROLLED")).toHaveLength(1);
    expect(r.state.privateState.tokenPoolById[`condition:${kind === blessed ? "blessed" : "cursed"}`]).toEqual([kind]);
    const restored: GameState = JSON.parse(JSON.stringify(r.state)), again = run(restored);
    expect(again.result.ok).toBe(false); expect(again.roll).not.toHaveBeenCalled(); expect(restored.players[0]!.conditionIds).toEqual([detained]);
  });
  it("preserves Lead seat order and surviving Blessed without resolving Detained", () => {
    const s = fixture(); s.players[0]!.conditionIds!.push(blessed); s.players[1]!.conditionIds = [cursed];
    const r = ok(run(s, content, [6, 6]).result);
    expect(r.events.filter(e => e.type === "CONDITION_RECKONING_ROLLED").map(e => e.playerId)).toEqual(["guest", "host"]);
    expect(r.state.players[0]!.conditionIds).toEqual([detained, blessed]);
  });
  it("restores Ongoing order and then handles only actual Condition triggers", () => {
    const s = fixture(); s.ongoingMythosCardIds = ["mythos_green_10", "mythos_green_15"];
    s.privateState.deckOrderById.assets = []; s.players[0]!.conditionIds!.push(blessed);
    const waiting = ok(run(s).result).state, restored: GameState = JSON.parse(JSON.stringify(waiting)), d = restored.pendingDecision!;
    expect(d.kind).toBe("choose_mythos_reckoning");
    const command = { type: "RESOLVE_DECISION" as const, decisionId: d.id, selectedOptionIds: ["mythos_green_15"] };
    expect(executeCommand(restored, "host", command, content, createDeterministicEngineContext({})).ok).toBe(false);
    const r = ok(executeCommand(restored, "guest", command, content, createDeterministicEngineContext({ dice: [1] })));
    expect(r.state.mythosDiscardIds).toEqual(["mythos_green_15", "mythos_green_10"]);
    expect(r.state.currentMythosCardId).toBe("mythos_yellow_01"); expect(r.state.currentMythosIconIndex).toBe(2);
    expect(r.state.players[0]!.conditionIds).toEqual([detained]); expect(r.state.pendingDecision).toBeUndefined();
  });
  for (const mutation of ["unknown", "counterfeit-copy", "forged-kind", "retagged-copy", "ambiguous", "duplicate-held", "duplicate-kind", "duplicate-pool", "duplicate-seat", "multiple-triggers", "debt", "possession"]) it(`rejects ${mutation} atomically before RNG`, () => {
    const s = fixture(), c = structuredClone(content);
    if (mutation === "unknown") s.players[0]!.conditionIds = ["condition_detained_99"];
    if (mutation === "counterfeit-copy") { s.players[0]!.conditionIds = ["condition_detained_99"]; c.conditions = [...c.conditions!, { id: "condition_detained_99", kind: "detained" }]; }
    if (mutation === "forged-kind") { s.players[0]!.conditionIds = ["condition_debt_01"]; c.conditions!.find(c => c.id === "condition_debt_01")!.kind = "detained"; }
    if (mutation === "retagged-copy") c.conditions!.find(c => c.id === detained)!.kind = "blessed";
    if (mutation === "ambiguous") c.conditions = [...c.conditions!, { id: detained, kind: "debt" }];
    if (mutation === "duplicate-held") s.players[0]!.conditionIds!.push(detained);
    if (mutation === "duplicate-kind") { s.players[0]!.conditionIds!.push("condition_detained_02"); s.privateState.tokenPoolById["condition:detained"] = ["condition_detained_03"]; }
    if (mutation === "duplicate-pool") s.privateState.tokenPoolById["condition:detained"]!.push(detained);
    if (mutation === "duplicate-seat") s.players[1]!.conditionIds = [detained];
    if (mutation === "multiple-triggers") s.players[0]!.conditionIds!.push(blessed, cursed);
    if (mutation === "debt") s.players[0]!.conditionIds!.push("condition_debt_01");
    if (mutation === "possession") s.players[0]!.assetIds = ["asset_whiskey"];
    const before = structuredClone(s), { result, roll } = run(s, c, [1]);
    expect(result.ok).toBe(false); expect(roll).not.toHaveBeenCalled(); expect(s).toEqual(before);
  });
  it("does not invent a direct Detained Reckoning or expose its reverse", () => {
    const s = fixture();
    expect(resolveConditionReckoning(s, "host", detained, content, createDeterministicEngineContext({}))).toMatchObject({ ok: false, error: { code: "CONDITION_EFFECT_UNSUPPORTED" } });
  });
});
