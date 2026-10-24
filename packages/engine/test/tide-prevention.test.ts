import { describe, expect, it } from "vitest";
import { createDeterministicEngineContext, executeCommand, projectStateForPlayer, type GameContent, type GameState, type CommandResult } from "../src/index.js";

const context = () => createDeterministicEngineContext({ ids: ["choice1", "choice2", "choice3", "choice4"] });
function fixture(health = 1, sanity = 1) {
  const rules: GameContent = {
    map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city", london: "city" } },
    investigators: { jim_culver: { startingLocationId: "arkham", health: 5, sanity: 4, skills: { lore: 3, influence: 3, observation: 2, strength: 2, will: 3 }, startingAssetIds: [], startingClues: 0 } },
    assets: [
      { id: "asset_whiskey", name: "Whiskey", cost: 1, nonCombatEncounterSupport: "sanity_prevention", engineEffects: [{ type: "discard_prevent_sanity_loss", amount: 2 }] },
      { id: "asset_bandages", name: "Bandages", cost: 1, nonCombatEncounterSupport: "health_prevention", engineEffects: [{ type: "discard_prevent_health_loss", amount: 2 }] },
    ], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
    conditions: [
      ...Array.from({ length: health }, (_, i) => ({ id: `condition_leg_injury_${String(i+1).padStart(2,"0")}`, kind: "leg_injury" as const, trait: "injury" as const })),
      ...Array.from({ length: sanity }, (_, i) => ({ id: `condition_paranoia_${String(i+1).padStart(2,"0")}`, kind: "paranoia" as const, trait: "madness" as const })),
      { id: "condition_blessed_01", kind: "blessed", trait: "boon" },
    ],
    mythosCards: [{ id: "mythos_yellow_16", color: "yellow", icons: [], effect: { type: "each_investigator_tide_of_despair" } }],
  };
  const state: GameState = {
    stateVersion: 4, phase: "mythos", ancientOneId: "azathoth", doom: 8, currentMythosCardId: "mythos_yellow_16", currentMythosIconIndex: 0,
    leadInvestigatorId: "host", activePlayerId: "host", players: [
      { id: "host", investigatorId: "jim_culver", locationId: "arkham", health: 5, sanity: 4, assetIds: [], clues: 2, conditionIds: [], skillImprovements: {} },
      { id: "guest", investigatorId: "jim_culver", locationId: "arkham", health: 5, sanity: 4, assetIds: ["asset_whiskey", "asset_bandages"], clues: 0, conditionIds: [], skillImprovements: {} },
    ], turnNumber: 1, actionsRemaining: 0, performedActions: [], monsterLocationIds: [], reserveAssetIds: [], assetDiscardIds: [],
    mysteryProgress: 0, mysteryTarget: 0, completedMysteryIds: [],
    privateState: { deckOrderById: { assets: [] }, tokenPoolById: { clues: [], "held_clues:host": ["clue1", "clue2"], "held_clues:guest": [] } },
  };
  return { state, rules };
}
function unwrap(result: CommandResult): GameState {
  if (!result.ok) throw new Error(result.error.code + ": " + result.error.message);
  return result.state;
}
function start(state: GameState, rules: GameContent) {
  const decision = unwrap(executeCommand(state, "host", { type: "ADVANCE_MYTHOS" }, rules, context()));
  return unwrap(choose(decision, rules, "lose_health_and_sanity", "host"));
}
function choose(state: GameState, rules: GameContent, option = "asset_whiskey", owner = "guest") {
  expect(state.pendingDecision).toBeDefined();
  return executeCommand(state, owner, { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: [option] }, rules, context());
}
const restore = (state: GameState): GameState => JSON.parse(JSON.stringify(state));

describe("Tide of Despair printed Item prevention", () => {
  it("privately offers a colleague both Items before simultaneous loss and resumes each seat once", () => {
    const { state, rules } = fixture(); const original = restore(state); const first = start(state, rules);
    expect(first.pendingDecision).toMatchObject({ playerId: "guest", continuation: "mythos_damage_prevention" });
    expect(first.pendingDecision?.prompt).toContain("Tide of Despair");
    expect(first.players[0]).toMatchObject({ health: 5, sanity: 4, clues: 2 });
    expect(projectStateForPlayer(first, "host").pendingDecision).not.toHaveProperty("optionIds");
    expect(projectStateForPlayer(first, "host")).not.toHaveProperty("privateState");
    expect(projectStateForPlayer(first, "guest").pendingDecision).toHaveProperty("optionIds");
    expect(choose(first, rules, "asset_whiskey", "host")).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
    const second = unwrap(choose(restore(first), rules));
    expect(second.players[0]).toMatchObject({ health: 5, sanity: 4 });
    const following = unwrap(choose(restore(second), rules, "asset_bandages"));
    expect(following.players[0]).toMatchObject({ health: 5, sanity: 4, clues: 2 });
    expect(following.pendingDecision).toMatchObject({ playerId: "guest", continuation: "mythos_tide_of_despair" });
    expect(following.privateState.tideOfDespairLoss).toBeUndefined();
    const done = unwrap(choose(restore(following), rules, "lose_health_and_sanity"));
    expect(done.players[1]).toMatchObject({ health: 3, sanity: 2 });
    expect(done.players[0]).toMatchObject({ health: 5, sanity: 4, clues: 2 });
    expect(done.assetDiscardIds).toEqual(["asset_whiskey", "asset_bandages"]);
    expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue1", "clue2"]);
    expect(done.pendingTideOfDespair).toBeUndefined(); expect(done.replacementWindow).toBe(true);
    expect(choose(second, rules, "asset_bandages").ok).toBe(true);
    expect(executeCommand(done, "guest", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: ["asset_bandages"] }, rules, context()).ok).toBe(false);
    expect(state).toEqual(original);
  });
  it("declines exact physical Items once per effect and applies simultaneous losses", () => {
    const { state, rules } = fixture(); const first = start(state, rules);
    const second = unwrap(choose(restore(first), rules, "skip"));
    expect(second.pendingDecision?.optionIds).toContain("asset_bandages");
    const following = unwrap(choose(restore(second), rules, "skip"));
    expect(following.players[0]).toMatchObject({ health: 3, sanity: 2, clues: 2 });
    expect(following.players[1]?.assetIds).toEqual(["asset_whiskey", "asset_bandages"]);
    const nextLoss = unwrap(choose(following, rules, "lose_health_and_sanity"));
    expect(nextLoss.pendingDecision?.optionIds).toContain("asset_whiskey");
  });
  it("allows partial prevention without applying either loss early", () => {
    const { state, rules } = fixture(); const first = start(state, rules);
    const second = unwrap(choose(first, rules, "asset_whiskey:prevent-1"));
    expect(second.players[0]?.sanity).toBe(4);
    const following = unwrap(choose(second, rules, "asset_bandages:prevent-1"));
    expect(following.players[0]).toMatchObject({ health: 4, sanity: 3, clues: 2 });
  });
  it("clears a lethal checkpoint before defeat and retains the next seat", () => {
    const { state, rules } = fixture(); state.players[0]!.health = state.players[0]!.sanity = 1;
    const first = start(state, rules); expect(first.pendingDefeat).toBeUndefined();
    const second = unwrap(choose(first, rules, "skip"));
    const dead = unwrap(choose(restore(second), rules, "skip"));
    expect(dead.pendingDefeat?.causes).toEqual(["health", "sanity"]);
    expect(dead.privateState.tideOfDespairLoss).toBeUndefined();
    expect(dead.pendingTideOfDespair?.remainingPlayerIds).toEqual(["guest"]);
    const next = unwrap(executeCommand(restore(dead), "host", { type: "RESOLVE_DEFEAT", cityId: "arkham", cause: "health", leadPlayerId: "guest" }, rules, context()));
    expect(next.pendingDecision).toMatchObject({ playerId: "guest", continuation: "mythos_tide_of_despair" });
    expect(next.players[1]).toMatchObject({ health: 5, sanity: 4 });
  });
  it("prevents lethal loss before defeat even at the unsupported awakening boundary", () => {
    const { state, rules } = fixture(); state.players[0]!.health = state.players[0]!.sanity = 1;
    state.ancientOneId = "cthulhu"; state.doom = 1;
    const first = start(state, rules); const second = unwrap(choose(first, rules));
    const saved = unwrap(choose(second, rules, "asset_bandages"));
    expect(saved.pendingDefeat).toBeUndefined(); expect(saved.players[0]).toMatchObject({ health: 1, sanity: 1 });
  });
  it("keeps unsupported awakening closed after prevention is declined", () => {
    const { state, rules } = fixture(); state.players[0]!.health = 1; state.ancientOneId = "cthulhu"; state.doom = 1;
    const first = start(state, rules); const second = unwrap(choose(first, rules, "skip"));
    const original = restore(second);
    expect(choose(second, rules, "skip")).toMatchObject({ ok: false, error: { code: "AWAKENING_UNSUPPORTED" } });
    expect(second).toEqual(original);
  });
  it("discards Blessed without starting loss or consuming any Item", () => {
    const { state, rules } = fixture(); state.players[0]!.conditionIds = ["condition_blessed_01"];
    const first = unwrap(executeCommand(state, "host", { type: "ADVANCE_MYTHOS" }, rules, context()));
    const following = unwrap(choose(first, rules, "discard_blessed", "host"));
    expect(following.players[0]).toMatchObject({ health: 5, sanity: 4, conditionIds: [] });
    expect(following.privateState.tideOfDespairLoss).toBeUndefined(); expect(following.assetDiscardIds).toEqual([]);
    expect(following.pendingDecision?.playerId).toBe("guest");
  });
  it.each(["remote", "defeated", "eliminated"])("excludes %s prevention holders", status => {
    const { state, rules } = fixture();
    if (status === "remote") state.players[1]!.locationId = "london"; else state.players[1]![status] = true;
    const next = start(state, rules); expect(next.players[0]).toMatchObject({ health: 3, sanity: 2, clues: 2 });
    expect(next.pendingDecision?.continuation).not.toBe("mythos_damage_prevention");
  });
  it.each(["moved", "missing", "duplicate", "substituted", "card", "lifecycle"])("rejects restored %s source/card without mutation even on decline", mode => {
    const { state, rules } = fixture(); const first = restore(start(state, rules));
    expect(first.pendingDecision?.continuation).toBe("mythos_damage_prevention");
    if (mode === "moved") first.players[1]!.locationId = "london";
    if (mode === "missing") first.players[1]!.assetIds = ["asset_bandages"];
    if (mode === "duplicate") first.assetDiscardIds.push("asset_whiskey");
    if (mode === "substituted") { first.players[1]!.assetIds = ["asset_bandages"]; first.pendingDecision!.optionIds = ["asset_bandages", "skip"]; }
    if (mode === "card") first.currentMythosCardId = "another";
    if (mode === "lifecycle") first.pendingTideOfDespair = undefined;
    const original = restore(first); expect(choose(first, rules, "skip").ok).toBe(false); expect(first).toEqual(original);
  });
});
