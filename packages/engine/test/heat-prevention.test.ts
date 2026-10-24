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
    mythosCards: [{ id: "mythos_yellow_14", color: "yellow", icons: [], effect: { type: "each_investigator_choose_heat_wave" } }],
  };
  const state: GameState = {
    stateVersion: 4, phase: "mythos", ancientOneId: "azathoth", doom: 8, currentMythosCardId: "mythos_yellow_14", currentMythosIconIndex: 0,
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
  return unwrap(choose(decision, rules, "lose_health", "host"));
}
function choose(state: GameState, rules: GameContent, option = "asset_whiskey", owner = "guest") {
  expect(state.pendingDecision).toBeDefined();
  return executeCommand(state, owner, { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: [option] }, rules, context());
}
const restore = (state: GameState): GameState => JSON.parse(JSON.stringify(state));

describe("Heat Wave printed Bandages prevention", () => {
  it.each([["asset_bandages",4],["asset_bandages:prevent-1",3],["skip",2]] as const)("resolves %s privately before loss and advances once", (option, health) => {
    const { state, rules } = fixture(); const original = restore(state); const first = start(state,rules);
    expect(first.pendingDecision).toMatchObject({playerId:"guest",continuation:"mythos_damage_prevention"});
    expect(first.pendingDecision?.prompt).toContain("Heat Wave");
    expect(first.pendingDecision?.optionIds).not.toContain("asset_whiskey");
    expect(first.players[0]).toMatchObject({health:5,sanity:4,clues:2});
    expect(projectStateForPlayer(first,"host").pendingDecision).not.toHaveProperty("optionIds");
    expect(projectStateForPlayer(first,"host")).not.toHaveProperty("privateState");
    expect(choose(first,rules,option,"host")).toMatchObject({ok:false,error:{code:"NOT_DECISION_OWNER"}});
    const next = unwrap(choose(restore(first),rules,option));
    expect(next.players[0]).toMatchObject({health,sanity:4,clues:2});
    expect(next.pendingDecision).toMatchObject({playerId:"guest",continuation:"mythos_heat_wave"});
    expect(next.assetDiscardIds).toEqual(option === "skip" ? [] : ["asset_bandages"]);
    const done = unwrap(choose(restore(next),rules,"become_delayed"));
    expect(done.players[1]).toMatchObject({delayed:true,health:5,sanity:4});
    expect(done.players[0]?.health).toBe(health);
    expect(done.pendingHeatWave).toBeUndefined();
    expect(executeCommand(done,"guest",{type:"RESOLVE_DECISION",decisionId:first.pendingDecision!.id,selectedOptionIds:[option]},rules,context()).ok).toBe(false);
    expect(state).toEqual(original);
  });
  it("keeps Delayed bypass free of prevention and forbids repeating Delayed", () => {
    const {state,rules}=fixture(); state.players[1]!.delayed=true;
    const first=unwrap(executeCommand(state,"host",{type:"ADVANCE_MYTHOS"},rules,context()));
    const next=unwrap(choose(first,rules,"become_delayed","host"));
    expect(next.players[0]).toMatchObject({health:5,delayed:true});
    expect(next.pendingDecision?.optionIds).toEqual(["lose_health"]);
    expect(next.assetDiscardIds).toEqual([]);
  });
  it("clears lethal loss before defeat and retains next seat", () => {
    const {state,rules}=fixture(); state.players[0]!.health=1;
    const first=start(state,rules); expect(first.pendingDefeat).toBeUndefined();
    const dead=unwrap(choose(restore(first),rules,"skip"));
    expect(dead.pendingDefeat?.causes).toEqual(["health"]);
    expect(dead.pendingHeatWave?.remainingPlayerIds).toEqual(["guest"]);
    const next=unwrap(executeCommand(restore(dead),"host",{type:"RESOLVE_DEFEAT",cityId:"arkham",cause:"health",leadPlayerId:"guest"},rules,context()));
    expect(next.pendingDecision).toMatchObject({playerId:"guest",continuation:"mythos_heat_wave"});
    expect(next.players[1]?.health).toBe(5);
  });
  it("allows saving a lethal loss before awakening boundary", () => {
    const {state,rules}=fixture(); state.players[0]!.health=2; state.ancientOneId="cthulhu";state.doom=1;
    const first=start(state,rules); const next=unwrap(choose(first,rules,"asset_bandages"));
    expect(next.players[0]?.health).toBe(1);expect(next.pendingDefeat).toBeUndefined();
    const original=restore(first);expect(choose(first,rules,"skip")).toMatchObject({ok:false,error:{code:"AWAKENING_UNSUPPORTED"}});expect(first).toEqual(original);
  });
  it.each(["remote","defeated","eliminated"])("excludes %s source", mode=>{
    const {state,rules}=fixture();if(mode==="remote")state.players[1]!.locationId="london";else state.players[1]![mode]=true;
    const next=start(state,rules);expect(next.players[0]?.health).toBe(2);expect(next.pendingDecision?.continuation).not.toBe("mythos_damage_prevention");
  });
  it.each(["moved","missing","duplicate","substituted","card","lifecycle"])("rejects restored %s even on decline",mode=>{
    const {state,rules}=fixture();const first=restore(start(state,rules));
    expect(first.pendingDecision?.continuation).toBe("mythos_damage_prevention");
    if(mode==="moved")first.players[1]!.locationId="london";
    if(mode==="missing")first.players[1]!.assetIds=[];
    if(mode==="duplicate")first.assetDiscardIds.push("asset_bandages");
    if(mode==="substituted"){first.players[1]!.assetIds=["asset_whiskey"];first.pendingDecision!.optionIds=["asset_whiskey","skip"];}
    if(mode==="card")first.currentMythosCardId="another";
    if(mode==="lifecycle")first.pendingHeatWave=undefined;
    const original=restore(first);expect(choose(first,rules,"skip").ok).toBe(false);expect(first).toEqual(original);
  });
});
