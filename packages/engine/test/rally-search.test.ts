import { describe, expect, it } from "vitest";
import { createDeterministicEngineContext, executeCommand, type GameContent, type GameState } from "../src/index.js";

const content: GameContent = {
  investigators: {}, assets: [
    { id: "item_a", value: 1, traits: ["item"], engineEffects: [] },
    { id: "item_b", value: 1, traits: ["item"], engineEffects: [] },
    { id: "ally_a", value: 1, traits: ["ally"], engineEffects: [] },
    { id: "ally_b", value: 1, traits: ["ally"], engineEffects: [] },
  ], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  mythosCards: [{ id: "mythos_yellow_05", color: "yellow", icons: [], effect: { type: "lead_gain_ally_asset" } }],
};
function ready(deck = ["item_a", "item_b"]): GameState {
  return {
    stateVersion: 9, phase: "mythos", leadInvestigatorId: "lead", activePlayerId: "guest",
    currentMythosCardId: "mythos_yellow_05", currentMythosIconIndex: 0,
    players: [{ id: "lead", assetIds: [], clues: 0, skillImprovements: {} },
      { id: "guest", assetIds: ["ally_b"], clues: 0, skillImprovements: {} }],
    turnNumber: 1, actionsRemaining: 0, performedActions: [], monsterLocationIds: [], reserveAssetIds: ["ally_a"], assetDiscardIds: [],
    mysteryProgress: 0, mysteryTarget: 0, completedMysteryIds: [], activeGateIds: [],
    privateState: { deckOrderById: { assets: deck, mythos: [] }, tokenPoolById: {} },
  };
}
const advance = { type: "ADVANCE_MYTHOS" } as const;

describe("Rally the People complete trait search", () => {
  it("shuffles an unsuccessful restored search without taking reserved or held Allies", () => {
    const before = JSON.parse(JSON.stringify(ready())) as GameState;
    const snapshot = structuredClone(before);
    const context = createDeterministicEngineContext({ shuffleIndexes: [0] });
    const denied = executeCommand(before, "guest", advance, content, context);
    expect(denied.ok).toBe(false);
    const result = executeCommand(before, "lead", advance, content, context);
    if (!result.ok) throw new Error(result.error.message);
    expect(result.state.privateState.deckOrderById.assets).toEqual(["item_b", "item_a"]);
    expect(result.state.players.map(p => p.assetIds)).toEqual([[], ["ally_b"]]);
    expect(result.state.reserveAssetIds).toEqual(["ally_a"]);
    expect(result.events.some(e => e.type === "ASSET_GAINED")).toBe(false);
    expect(result.state.currentMythosCardId).toBeUndefined();
    expect(result.state.replacementWindow).toBe(true);
    expect(result.state.stateVersion).toBe(10);
    expect(before).toEqual(snapshot);
    expect(executeCommand(result.state, "lead", advance, content, context).ok).toBe(false);
  });

  it("takes the bottommost Ally from the deck before considering discard", () => {
    const before = ready(["ally_a", "item_a", "ally_b", "item_b"]);
    before.reserveAssetIds = [];
    before.players[1]!.assetIds = [];
    const result = executeCommand(before, "lead", advance, content, createDeterministicEngineContext({ shuffleIndexes: [0, 0] }));
    if (!result.ok) throw new Error(result.error.message);
    expect(result.state.players[0]!.assetIds).toEqual(["ally_b"]);
    expect(result.state.privateState.deckOrderById.assets).toEqual(["item_a", "item_b", "ally_a"]);
    expect(result.events).toContainEqual({ type: "ASSET_GAINED", playerId: "lead", assetId: "ally_b", source: "mythos" });
    expect(before.privateState.deckOrderById.assets).toEqual(["ally_a", "item_a", "ally_b", "item_b"]);
  });

  it("searches discard only after deck absence and still shuffles the searched deck", () => {
    const before = ready();
    before.reserveAssetIds = [];
    before.assetDiscardIds = ["ally_a"];
    const result = executeCommand(before, "lead", advance, content, createDeterministicEngineContext({ shuffleIndexes: [0] }));
    if (!result.ok) throw new Error(result.error.message);
    expect(result.state.privateState.deckOrderById.assets).toEqual(["item_b", "item_a"]);
    expect(result.state.assetDiscardIds).toEqual([]);
    expect(result.state.players[0]!.assetIds).toEqual(["ally_a"]);
  });

  it.each([{ deck: [] }, { deck: ["item_a"] }])("completes a no-gain search with zero random indices for $deck", ({ deck }) => {
    const before = ready(deck);
    const result = executeCommand(before, "lead", advance, content, createDeterministicEngineContext({}));
    if (!result.ok) throw new Error(result.error.message);
    expect(result.state.privateState.deckOrderById.assets).toEqual(deck);
    expect(result.state.currentMythosCardId).toBeUndefined();
  });

  it("leaves the original Event and inventory unchanged when shuffle input is missing", () => {
    const before = ready(), snapshot = structuredClone(before);
    expect(() => executeCommand(before, "lead", advance, content, createDeterministicEngineContext({}))).toThrow(/shuffle/);
    expect(before).toEqual(snapshot);
    const retried = executeCommand(before, "lead", advance, content, createDeterministicEngineContext({ shuffleIndexes: [0] }));
    if (!retried.ok) throw new Error(retried.error.message);
    expect(retried.state.privateState.deckOrderById.assets).toEqual(["item_b", "item_a"]);
  });
});
