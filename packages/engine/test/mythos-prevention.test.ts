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
      { id: "condition_debt_01", kind: "debt", trait: "deal" },
    ],
    mythosCards: [{ id: "mythos_yellow_17", color: "yellow", icons: [], effect: { type: "each_investigator_from_bad_to_worse" } }],
  };
  const state: GameState = {
    stateVersion: 4, phase: "mythos", ancientOneId: "azathoth", doom: 8, currentMythosCardId: "mythos_yellow_17", currentMythosIconIndex: 0,
    leadInvestigatorId: "host", activePlayerId: "host", players: [
      { id: "host", investigatorId: "jim_culver", locationId: "arkham", health: 5, sanity: 4, assetIds: [], clues: 2, conditionIds: rules.conditions!.map(c => c.id), skillImprovements: {} },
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
  return unwrap(executeCommand(state, "host", { type: "ADVANCE_MYTHOS" }, rules, context()));
}
function choose(state: GameState, rules: GameContent, option = "asset_whiskey", owner = "guest") {
  expect(state.pendingDecision).toBeDefined();
  return executeCommand(state, owner, { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: [option] }, rules, context());
}
const restore = (state: GameState): GameState => JSON.parse(JSON.stringify(state));

describe("From Bad to Worse printed Item prevention", () => {
  it("pauses before both losses and Clue discard, privately asks colleague and resumes once", () => {
    const { state, rules } = fixture(); const original = restore(state); const offered = start(state, rules);
    expect(offered.pendingDecision).toMatchObject({ playerId: "guest", continuation: "mythos_damage_prevention" });
    expect(offered.players[0]).toMatchObject({ health: 5, sanity: 4, clues: 2 });
    expect(projectStateForPlayer(offered, "host").pendingDecision).not.toHaveProperty("optionIds");
    expect(projectStateForPlayer(offered, "guest").pendingDecision).toHaveProperty("optionIds");
    expect(choose(offered, rules, "asset_whiskey", "host")).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
    const bandages = unwrap(choose(restore(offered), rules));
    expect(bandages.players[0]).toMatchObject({ health: 5, sanity: 4, clues: 2 });
    expect(bandages.pendingDecision?.optionIds).toContain("asset_bandages");
    const done = unwrap(choose(restore(bandages), rules, "asset_bandages"));
    expect(done.players[0]).toMatchObject({ health: 5, sanity: 4, clues: 1 });
    expect(done.assetDiscardIds).toEqual(["asset_whiskey", "asset_bandages"]);
    expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);
    expect(done.pendingFromBadToWorse).toBeUndefined(); expect(done.pendingDecision).toBeUndefined();
    expect(done.replacementWindow).toBe(true); expect(state).toEqual(original);
    expect(executeCommand(done, "guest", { type: "RESOLVE_DECISION", decisionId: bandages.pendingDecision!.id, selectedOptionIds: ["asset_bandages"] }, rules, context()).ok).toBe(false);
  });
  it("declines each exact physical source once and applies simultaneous original losses", () => {
    const { state, rules } = fixture(2, 2); const first = start(state, rules);
    const second = unwrap(choose(restore(first), rules, "skip"));
    expect(second.pendingDecision?.optionIds).toContain("asset_bandages");
    const done = unwrap(choose(restore(second), rules, "skip"));
    expect(done.players[0]).toMatchObject({ health: 3, sanity: 2, clues: 1 });
    expect(done.players[1]?.assetIds).toEqual(["asset_whiskey", "asset_bandages"]); expect(done.assetDiscardIds).toEqual([]);
  });
  it("allows one-point prevention and never heals on a two-point discard", () => {
    const { state, rules } = fixture(0, 3); const first = start(state, rules);
    expect(first.pendingDecision?.optionIds).toContain("asset_whiskey:prevent-1");
    const done = unwrap(choose(first, rules, "asset_whiskey:prevent-1"));
    expect(done.players[0]?.sanity).toBe(2); expect(done.players[0]?.health).toBe(5);
  });
  it("prevents lethal Sanity before defeat and retains subsequent seats", () => {
    const { state, rules } = fixture(0, 1); state.players[0]!.sanity = 1;
    state.players[1]!.conditionIds = ["condition_paranoia_01"];
    const first = start(state, rules); expect(first.pendingDefeat).toBeUndefined();
    const done = unwrap(choose(restore(first), rules));
    expect(done.players[0]?.sanity).toBe(1); expect(done.players[1]?.sanity).toBe(3);
    expect(done.pendingDefeat).toBeUndefined(); expect(done.replacementWindow).toBe(true);
  });
  it("retains both lethal causes and resumes remaining seats only after defeat", () => {
    const { state, rules } = fixture(); state.players[0]!.health = state.players[0]!.sanity = 1;
    state.players[1]!.conditionIds = ["condition_paranoia_01"];
    const first = start(state, rules); const second = unwrap(choose(first, rules, "skip"));
    const dead = unwrap(choose(restore(second), rules, "skip"));
    expect(dead.pendingDefeat?.causes).toEqual(["health", "sanity"]);
    expect(dead.players[0]?.clues).toBe(1); expect(dead.players[1]?.sanity).toBe(4);
    expect(dead.pendingFromBadToWorse?.remainingPlayerIds).toEqual(["guest"]);
    const next = unwrap(executeCommand(restore(dead), "host", { type: "RESOLVE_DEFEAT", cityId: "arkham", cause: "health", leadPlayerId: "guest" }, rules, context()));
    expect(next.pendingDecision?.playerId).toBe("guest"); // preserved Whiskey can prevent the next distinct effect
    const done = unwrap(choose(next, rules)); expect(done.players[1]?.sanity).toBe(4);
    expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);
  });
  it.each(["remote", "defeated", "eliminated"])("excludes %s holders", status => {
    const { state, rules } = fixture();
    if (status === "remote") state.players[1]!.locationId = "london";
    else state.players[1]![status] = true;
    const done = start(state, rules); expect(done.pendingDecision).toBeUndefined();
    expect(done.players[0]).toMatchObject({ health: 4, sanity: 3, clues: 1 });
  });
  it("does not prompt for irrelevant or zero loss", () => {
    const { state, rules } = fixture(0, 0); const done = start(state, rules);
    expect(done.pendingDecision).toBeUndefined(); expect(done.players[0]?.sanity).toBe(4);
  });
  it("rejects duplicate physical sources before any prefix loss", () => {
    const { state, rules } = fixture(); state.reserveAssetIds = ["asset_whiskey"];
    const original = restore(state); expect(executeCommand(state, "host", { type: "ADVANCE_MYTHOS" }, rules, context()).ok).toBe(false);
    expect(state).toEqual(original);
  });
  it.each(["moved", "missing", "duplicate", "substituted", "card"])("rejects restored %s source/card without mutation", mode => {
    const { state, rules } = fixture(); const offered = restore(start(state, rules));
    if (mode === "moved") offered.players[1]!.locationId = "london";
    if (mode === "missing") offered.players[1]!.assetIds = ["asset_bandages"];
    if (mode === "duplicate") offered.assetDiscardIds.push("asset_whiskey");
    if (mode === "substituted") { offered.players[1]!.assetIds = ["asset_bandages"]; offered.pendingDecision!.optionIds = ["asset_bandages", "skip"]; }
    if (mode === "card") offered.currentMythosCardId = "another";
    const original = restore(offered); expect(choose(offered, rules, "skip").ok).toBe(false); expect(offered).toEqual(original);
  });
});
