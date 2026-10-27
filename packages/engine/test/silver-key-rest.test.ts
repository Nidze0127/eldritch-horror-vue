import { describe, expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { pendingDecisionSchema } from "@eldritch/protocol";
import { createLobby, createDeterministicEngineContext, executeCommand, projectPublicState, type GameState, type GameContent, type CommandResult } from "../src/index.js";

const box = "asset_puzzle_box", tome = "artifact_ttka_halot";
const content: GameContent = {
  assets: baseGameAssets, artifacts: baseGameArtifacts,
  investigators: { akachi_onyele: { startingLocationId: "arkham", health: 5, sanity: 7, startingAssetIds: [], startingClues: 0, skills: { lore: 2, influence: 2, observation: 2, strength: 2, will: 2 } } },
  map: { locationTypes: { arkham: "city", london: "city" }, adjacentLocationIds: {}, routes: [] },
  mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  conditions: [{ id: "condition_cursed_01", kind: "cursed" }, { id: "condition_blessed_01", kind: "blessed" }, { id: "condition_paranoia_01", kind: "paranoia" }],
  clues: [{ id: "clue_arkham", locationId: "arkham" }],
};
function fixture(): GameState {
  const state = createLobby(["host", "guest"]); state.phase = "action"; state.activePlayerId = state.leadInvestigatorId = "host"; state.actionsRemaining = 2;
  Object.assign(state.players[0]!, { investigatorId: "akachi_onyele", locationId: "arkham", health: 2, maxHealth: 5, sanity: 3, maxSanity: 7, assetIds: [box], artifactIds: [], conditionIds: [] });
  Object.assign(state.players[1]!, { investigatorId: "akachi_onyele", locationId: "arkham", health: 5, sanity: 7, assetIds: [] });
  state.privateState.deckOrderById.artifacts = [tome, ...baseGameArtifacts.filter(card => card.id !== tome).map(card => card.id)];
  state.privateState.tokenPoolById = { clues: ["clue_arkham"], clue_discard: [], "held_clues:host": [], "condition:cursed": ["condition_cursed_01"], "condition:blessed": ["condition_blessed_01"], "condition:paranoia": ["condition_paranoia_01"] };
  state.turnNumber = 1; state.privateState.silverKey = { schemaVersion: 1, round: 1 };
  state.players[0]!.artifactIds = ["artifact_the_silver_key"];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_the_silver_key");
  return state;
}
function context(dice: number[] = []) { return createDeterministicEngineContext({ dice, ids: Array.from({ length: 20 }, (_, i) => `decision-${i}`) }); }
function unwrap(result: CommandResult) { expect(result.ok).toBe(true); if (!result.ok) throw new Error(result.error.message); return result.state; }
function rest(state = fixture()) { return unwrap(executeCommand(state, "host", { type: "REST" }, content, context())); }
function resolve(state: GameState, selection: string[], dice: number[] = [], actor = "host") {
  return executeCommand(state, actor, { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: selection }, content, context(dice));
}
function attempt(state = rest(), dice = [6]) { return resolve(state, [`${box}:attempt`], dice); }
function withClue(state = fixture()) {
  state.players[0]!.clues = 1; state.privateState.tokenPoolById.clues = []; state.privateState.tokenPoolById["held_clues:host"] = ["clue_arkham"]; return state;
}

describe("Silver Key Puzzle Box Rest", () => {
  it("discounts zero-Clue reroll after JSON and completes exact draw/action once", () => {
    const rolled = unwrap(attempt(rest(), [1]));
    expect(rolled.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    const paid = resolve(JSON.parse(JSON.stringify(rolled)), ["silver-key-discount:0"], [6]);
    const done = unwrap(paid);
    expect(done.players[0]!.artifactIds).toEqual(["artifact_the_silver_key", tome]);
    expect(done.assetDiscardIds).toEqual([box]); expect(done.actionsRemaining).toBe(1);
    expect(done.players[0]!.health).toBe(3); expect(done.players[0]!.sanity).toBe(4);
    expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(done.privateState.tokenPoolById).toEqual(rolled.privateState.tokenPoolById);
    expect(done.pendingRest).toBeUndefined(); expect(done.privateState).not.toHaveProperty("silverKeyRest");
    expect(paid.ok && paid.events.filter(e => e.type === "ARTIFACT_CLUE_DISCOUNT_USED")).toHaveLength(1);
    expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: rolled.pendingDecision!.id, selectedOptionIds: ["silver-key-discount:0"] }, content, context([6])).ok).toBe(false);
  });
  it("keeps paid alternatives and declines without consuming discount", () => {
    const rolled = unwrap(attempt(rest(withClue()), [1]));
    expect(rolled.pendingDecision!.optionIds).toContain("die-0");
    const paid = unwrap(resolve(rolled, ["die-0"], [1]));
    expect(paid.privateState.silverKey!.discountUsedRound).toBeUndefined();
    expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["clue_arkham"]);
    const done = unwrap(resolve(paid, [])); expect(done.actionsRemaining).toBe(1);
    expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
    expect(unwrap(resolve(rest(), [`${box}:skip`])).actionsRemaining).toBe(1);
  });
  it("respects spent round use and keeps failed Box", () => {
    const s = fixture(); s.privateState.silverKey!.discountUsedRound = 1;
    const done = unwrap(attempt(rest(s), [1])); expect(done.pendingDecision).toBeUndefined();
    expect(done.players[0]!.assetIds).toEqual([box]); expect(done.actionsRemaining).toBe(1);
  });
  it("binds choices/test/draw/usage even on decline before RNG", () => {
    for (const testing of [false, true]) for (const mutate of [
      (s: GameState) => { delete (s.privateState as unknown as Record<string, unknown>).silverKeyRest; },
      (s: GameState) => { s.privateState.silverKey!.discountUsedRound = 1; },
      (s: GameState) => { s.pendingRest!.remainingAssetIds = []; },
      (s: GameState) => { s.privateState.deckOrderById.artifacts!.reverse(); },
      (s: GameState) => { s.players[0]!.sanity = 1; },
      (s: GameState) => { s.pendingDecision!.optionLabels = {}; },
      (s: GameState) => { s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); },
    ]) {
      const pending = testing ? unwrap(attempt(rest(), [1])) : rest(); mutate(pending);
      const before = structuredClone(pending), rng = context([4]);
      expect(executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: testing ? [] : [`${box}:skip`] }, content, rng).ok).toBe(false);
      expect(pending).toEqual(before); expect(rng.rollDie()).toBe(4);
    }
  });
  it("rejects owner forgery, source definition and multi-die Trish before RNG", () => {
    const rolled = unwrap(attempt(rest(), [1])); expect(resolve(rolled, [], [], "guest").ok).toBe(false);
    expect(JSON.stringify(projectPublicState(rolled))).not.toMatch(/silverKeyRest|silver-key-discount|held_clues/);
    const corrupt = structuredClone(rolled); corrupt.activeTest!.dice[0] = 6; expect(resolve(corrupt, []).ok).toBe(false);
    const s = fixture(); s.players[0]!.skillImprovements.observation = 2; s.players[1]!.investigatorId = "trish_scarborough";
    const p = rest(s), rng = context([4]); expect(executeCommand(p, "host", { type: "RESOLVE_DECISION", decisionId: p.pendingDecision!.id, selectedOptionIds: [`${box}:attempt`] }, content, rng).ok).toBe(false); expect(rng.rollDie()).toBe(4);
  });
  it("retains private remaining Witch Doctor choice after a successful discounted draw", () => {
    const s = fixture(); s.players[1]!.assetIds = ["asset_witch_doctor"];
    const rolled = unwrap(attempt(rest(s), [1]));
    const after = unwrap(resolve(rolled, ["silver-key-discount:0"], [6]));
    expect(after.actionsRemaining).toBe(2); expect(after.pendingRest!.remainingAssetIds).toEqual(["asset_witch_doctor"]);
    expect(after.privateState).toHaveProperty("silverKeyRest");
    const missing = structuredClone(after); delete missing.privateState.silverKeyRest;
    expect(resolve(missing, ["asset_witch_doctor:health"]).ok).toBe(false);
    const wholeMissing = structuredClone(after); delete wholeMissing.privateState.silverKeyRest; delete wholeMissing.pendingRest;
    wholeMissing.privateState.silverKey!.discountUsedRound = undefined;
    expect(resolve(wholeMissing, ["asset_witch_doctor:health"]).ok).toBe(false);
    const bad = structuredClone(after); bad.privateState.silverKey!.discountUsedRound = undefined;
    expect(resolve(bad, ["asset_witch_doctor:health"]).ok).toBe(false);
    const done = unwrap(resolve(JSON.parse(JSON.stringify(after)), ["asset_witch_doctor:health"]));
    expect(done.players[0]!.health).toBe(4); expect(done.actionsRemaining).toBe(1);
    expect(done.privateState).not.toHaveProperty("silverKeyRest"); expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  });
  it("binds Key absence and canonical definition before any attempt", () => {
    const s = fixture(); s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
    const paused = rest(s); paused.players[0]!.artifactIds = ["artifact_the_silver_key"];
    paused.privateState.deckOrderById.artifacts = paused.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_the_silver_key");
    expect(resolve(paused, [`${box}:skip`]).ok).toBe(false);
    const original = rest(), data = structuredClone(content); data.artifacts!.find(c => c.id === "artifact_the_silver_key")!.traits = ["item"];
    const rng = context([4]); expect(executeCommand(original, "host", { type: "RESOLVE_DECISION", decisionId: original.pendingDecision!.id, selectedOptionIds: [`${box}:attempt`] }, data, rng).ok).toBe(false); expect(rng.rollDie()).toBe(4);
  });

});
