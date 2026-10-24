import { describe, expect, it } from "vitest";
import { createDeterministicEngineContext, executeCommand, projectStateForPlayer, type GameContent, type GameState, type CommandResult } from "../src/index.js";

const context = () => createDeterministicEngineContext({ ids: ["choice1", "choice2", "choice3", "choice4"] });
function fixture(health = 1, sanity = 1) {
  const rules: GameContent = {
    map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city", london: "city" } },
    investigators: { jim_culver: { startingLocationId: "arkham", health: 5, sanity: 4, skills: { lore: 3, influence: 3, observation: 2, strength: 2, will: 3 }, startingAssetIds: [], startingClues: 0 } },
    assets: [
      { id: "asset_ally", name: "Ally", cost: 1, traits: ["ally"], engineEffects: [] },
      { id: "asset_other_ally", name: "Other Ally", cost: 1, traits: ["ally"], engineEffects: [] },
      { id: "asset_whiskey", name: "Whiskey", cost: 1, traits: ["item"], nonCombatEncounterSupport: "sanity_prevention", engineEffects: [{ type: "discard_prevent_sanity_loss", amount: 2 }] },
      { id: "asset_bandages", name: "Bandages", cost: 1, traits: ["item"], nonCombatEncounterSupport: "health_prevention", engineEffects: [{ type: "discard_prevent_health_loss", amount: 2 }] },
    ], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
    conditions: [
      ...Array.from({ length: health }, (_, i) => ({ id: `condition_leg_injury_${String(i+1).padStart(2,"0")}`, kind: "leg_injury" as const, trait: "injury" as const })),
      ...Array.from({ length: sanity }, (_, i) => ({ id: `condition_paranoia_${String(i+1).padStart(2,"0")}`, kind: "paranoia" as const, trait: "madness" as const })),
      { id: "condition_blessed_01", kind: "blessed", trait: "boon" },
    ],
    mythosCards: [{ id: "mythos_green_11", color: "green", icons: [], effect: { type: "each_investigator_with_ally_betrayed" } }],
  };
  const state: GameState = {
    stateVersion: 4, phase: "mythos", ancientOneId: "azathoth", doom: 8, currentMythosCardId: "mythos_green_11", currentMythosIconIndex: 0,
    leadInvestigatorId: "host", activePlayerId: "host", players: [
      { id: "host", investigatorId: "jim_culver", locationId: "arkham", health: 5, sanity: 4, assetIds: ["asset_ally"], clues: 2, conditionIds: [], skillImprovements: {} },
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
  return unwrap(choose(decision, rules, "asset_ally", "host"));
}
function choose(state: GameState, rules: GameContent, option = "asset_whiskey", owner = "guest") {
  expect(state.pendingDecision).toBeDefined();
  return executeCommand(state, owner, { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: [option] }, rules, context());
}
const restore = (state: GameState): GameState => JSON.parse(JSON.stringify(state));

describe("Unexpected Betrayal printed Bandages prevention", () => {
  it.each([["asset_bandages",4],["asset_bandages:prevent-1",3],["skip",2]] as const)("resolves %s before exact Ally discard once", (option, health) => {
    const {state,rules}=fixture();const original=restore(state);const first=start(state,rules);
    expect(first.pendingDecision).toMatchObject({playerId:"guest",continuation:"mythos_damage_prevention"});
    expect(first.pendingDecision?.prompt).toContain("Unexpected Betrayal");
    expect(first.pendingDecision?.optionIds).not.toContain("asset_whiskey");
    expect(first.players[0]).toMatchObject({health:5,assetIds:["asset_ally"]});
    expect(projectStateForPlayer(first,"host").pendingDecision).not.toHaveProperty("optionIds");
    expect(projectStateForPlayer(first,"host")).not.toHaveProperty("privateState");
    expect(choose(first,rules,option,"host")).toMatchObject({ok:false,error:{code:"NOT_DECISION_OWNER"}});
    const done=unwrap(choose(restore(first),rules,option));
    expect(done.players[0]).toMatchObject({health,sanity:4,clues:2,assetIds:[]});
    expect(done.assetDiscardIds).toEqual(option==="skip"?["asset_ally"]:["asset_bandages","asset_ally"]);
    expect(done.pendingUnexpectedBetrayal).toBeUndefined();expect(done.privateState.unexpectedBetrayalLoss).toBeUndefined();
    expect(done.replacementWindow).toBe(true);
    expect(executeCommand(done,"guest",{type:"RESOLVE_DECISION",decisionId:first.pendingDecision!.id,selectedOptionIds:[option]},rules,context()).ok).toBe(false);
    expect(state).toEqual(original);
  });
  it("keeps next Ally holder queued and does not repeat the first discard",()=>{
    const {state,rules}=fixture();state.players[1]!.assetIds.push("asset_other_ally");
    const next=unwrap(choose(restore(start(state,rules)),rules,"asset_bandages"));
    expect(next.pendingDecision).toMatchObject({playerId:"guest",continuation:"mythos_unexpected_betrayal",optionIds:["asset_other_ally"]});
    const done=unwrap(choose(restore(next),rules,"asset_other_ally"));
    expect(done.players.map(p=>p.health)).toEqual([4,2]);expect(done.assetDiscardIds).toEqual(["asset_bandages","asset_ally","asset_other_ally"]);
  });
  it("discards Ally before lethal defeat and retains next seat",()=>{
    const {state,rules}=fixture();state.players[0]!.health=1;state.players[1]!.assetIds.push("asset_other_ally");
    const first=start(state,rules);expect(first.pendingDefeat).toBeUndefined();
    const dead=unwrap(choose(restore(first),rules,"skip"));
    expect(dead.pendingDefeat?.causes).toEqual(["health"]);expect(dead.assetDiscardIds).toEqual(["asset_ally"]);
    expect(dead.privateState.unexpectedBetrayalLoss).toBeUndefined();
    const next=unwrap(executeCommand(restore(dead),"host",{type:"RESOLVE_DEFEAT",cityId:"arkham",cause:"health",leadPlayerId:"guest"},rules,context()));
    expect(next.pendingDecision).toMatchObject({playerId:"guest",continuation:"mythos_unexpected_betrayal"});
    expect(next.players[1]?.health).toBe(5);expect(next.assetDiscardIds.filter(id=>id==="asset_ally")).toHaveLength(1);
  });
  it("allows prevention rescue before unsupported awakening and rolls back decline",()=>{
    const {state,rules}=fixture();state.players[0]!.health=2;state.ancientOneId="cthulhu";state.doom=1;
    const first=start(state,rules);expect(unwrap(choose(first,rules,"asset_bandages")).players[0]?.health).toBe(1);
    const original=restore(first);expect(choose(first,rules,"skip")).toMatchObject({ok:false,error:{code:"AWAKENING_UNSUPPORTED"}});expect(first).toEqual(original);
  });
  it.each(["remote","defeated","eliminated"])("excludes %s source",mode=>{
    const {state,rules}=fixture();if(mode==="remote")state.players[1]!.locationId="london";else state.players[1]![mode]=true;
    const done=start(state,rules);expect(done.players[0]?.health).toBe(2);expect(done.assetDiscardIds).toEqual(["asset_ally"]);
    expect(done.pendingDecision?.continuation).not.toBe("mythos_damage_prevention");
  });
  it.each(["moved","missing","duplicate","ally_missing","ally_substituted","ally_duplicate","card","lifecycle"])("rejects restored %s even on decline",mode=>{
    const {state,rules}=fixture();const first=restore(start(state,rules));expect(first.pendingDecision?.continuation).toBe("mythos_damage_prevention");
    if(mode==="moved")first.players[1]!.locationId="london";
    if(mode==="missing")first.players[1]!.assetIds=[];
    if(mode==="duplicate")first.assetDiscardIds.push("asset_bandages");
    if(mode==="ally_missing")first.players[0]!.assetIds=[];
    if(mode==="ally_substituted")first.players[0]!.assetIds=["asset_other_ally"];
    if(mode==="ally_duplicate")first.assetDiscardIds.push("asset_ally");
    if(mode==="card")first.currentMythosCardId="another";
    if(mode==="lifecycle")first.pendingUnexpectedBetrayal=undefined;
    const original=restore(first);expect(choose(first,rules,"skip").ok).toBe(false);expect(first).toEqual(original);
  });
});
