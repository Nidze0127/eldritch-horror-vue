import { describe, expect, it } from "vitest";
import { createDeterministicEngineContext, executeCommand, type EngineContext, type GameContent, type GameState } from "../src/index.js";

const content: GameContent = {
  investigators: {}, assets: ["item_a", "item_b", "ally_a", "ally_b"].map(id => ({
    id, value: 1, traits: [id.startsWith("ally") ? "ally" : "item"], engineEffects: [],
  })), mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  mythosCards: [{ id: "mythos_yellow_05", color: "yellow", icons: [], effect: { type: "lead_gain_ally_asset" } }],
};
function ready(deck: string[], discard: string[]): GameState {
  return {
    stateVersion: 9, phase: "mythos", leadInvestigatorId: "lead", activePlayerId: "guest",
    currentMythosCardId: "mythos_yellow_05", currentMythosIconIndex: 0,
    players: [{ id: "lead", assetIds: [], clues: 0, skillImprovements: {} },
      { id: "guest", assetIds: [], clues: 0, skillImprovements: {} }],
    turnNumber: 1, actionsRemaining: 0, performedActions: [], monsterLocationIds: [], reserveAssetIds: [], assetDiscardIds: discard,
    mysteryProgress: 0, mysteryTarget: 0, completedMysteryIds: [], activeGateIds: [],
    privateState: { deckOrderById: { assets: deck, mythos: [] }, tokenPoolById: {} },
  };
}
const advance = { type: "ADVANCE_MYTHOS" } as const;
const physical = (s: GameState) => [...s.privateState.deckOrderById.assets!, ...s.assetDiscardIds,
  ...s.reserveAssetIds, ...s.players.flatMap(p => p.assetIds)].sort();

describe("Rally immediate Asset deck recycling", () => {
  it.each([
    { name: "last deck Ally", deck: ["ally_a"], discard: ["item_a", "item_b"], rolls: [0], held: ["ally_a"], want: ["item_b", "item_a"] },
    { name: "restored empty deck before selection", deck: [], discard: ["ally_a", "ally_b", "item_a"], rolls: [0, 0, 0], held: ["ally_a"], want: ["item_a", "ally_b"] },
    { name: "empty deck without an Ally", deck: [], discard: ["item_a", "item_b"], rolls: [0, 1], held: [], want: ["item_b", "item_a"] },
    { name: "singleton recycled discard", deck: ["ally_a"], discard: ["item_a"], rolls: [], held: ["ally_a"], want: ["item_a"] },
    { name: "exhausted supply", deck: [], discard: [], rolls: [], held: [], want: [] },
  ])("completes $name once, conserving physical cards", ({ deck, discard, rolls, held, want }) => {
    const before = JSON.parse(JSON.stringify(ready(deck, discard))) as GameState, snapshot = structuredClone(before);
    const context = createDeterministicEngineContext({ shuffleIndexes: rolls });
    expect(executeCommand(before, "guest", advance, content, context).ok).toBe(false);
    const result = executeCommand(before, "lead", advance, content, context);
    if (!result.ok) throw new Error(result.error.message);
    expect(result.state.players[0]!.assetIds).toEqual(held);
    expect(result.state.privateState.deckOrderById.assets).toEqual(want);
    expect(result.state.assetDiscardIds).toEqual([]);
    expect(physical(result.state)).toEqual(physical(snapshot));
    expect(result.events.filter(e => e.type === "ASSET_GAINED")).toHaveLength(held.length);
    expect(result.state.currentMythosCardId).toBeUndefined();
    expect(result.state.stateVersion).toBe(10);
    expect(before).toEqual(snapshot);
    expect(executeCommand(JSON.parse(JSON.stringify(result.state)) as GameState, "lead", advance, content, context).ok).toBe(false);
  });

  it.each([false, true])("rejects invalid recycle atomically before/after gain (pre=%s)", pre => {
    const before = ready(pre ? [] : ["ally_a"], ["item_a", "item_b"]), snapshot = structuredClone(before);
    const context: EngineContext = { ...createDeterministicEngineContext({}), shuffle: ids => ids.length > 1 ? [ids[0]!, ids[0]!] : [...ids] };
    const result = executeCommand(before, "lead", advance, content, context);
    expect(result).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
    expect(before).toEqual(snapshot);
    const retry = executeCommand(before, "lead", advance, content, createDeterministicEngineContext({ shuffleIndexes: pre ? [0, 0] : [0] }));
    expect(retry.ok).toBe(true);
  });

  it("keeps the Event retryable when post-gain recycling lacks RNG", () => {
    const before = ready(["ally_a"], ["item_a", "item_b"]), snapshot = structuredClone(before);
    expect(executeCommand(before, "lead", advance, content, createDeterministicEngineContext({})))
      .toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
    expect(before).toEqual(snapshot);
    const retry = executeCommand(before, "lead", advance, content, createDeterministicEngineContext({ shuffleIndexes: [0] }));
    if (!retry.ok) throw new Error(retry.error.message);
    expect(retry.state.players[0]!.assetIds).toEqual(["ally_a"]);
    expect(retry.state.privateState.deckOrderById.assets).toEqual(["item_b", "item_a"]);
  });
});
