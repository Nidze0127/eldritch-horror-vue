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
    ], gates: [{id:"g1",locationId:"arkham",omenSymbol:"eclipse"},{id:"g2",locationId:"london",omenSymbol:"eclipse"},{id:"g3",locationId:"arkham",omenSymbol:"eclipse"}], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
    conditions: [
      ...Array.from({ length: health }, (_, i) => ({ id: `condition_leg_injury_${String(i+1).padStart(2,"0")}`, kind: "leg_injury" as const, trait: "injury" as const })),
      ...Array.from({ length: sanity }, (_, i) => ({ id: `condition_paranoia_${String(i+1).padStart(2,"0")}`, kind: "paranoia" as const, trait: "madness" as const })),
      { id: "condition_blessed_01", kind: "blessed", trait: "boon" },
    ],
    mythosCards: [{ id: "mythos_green_08", color: "green", icons: [], effect: { type: "torn_asunder" } }],
  };
  const state: GameState = {
    stateVersion: 4, phase: "mythos", ancientOneId: "azathoth", doom: 8, currentMythosCardId: "mythos_green_08", currentMythosIconIndex: 0,
    omen: 2, activeGateIds: ["g1","g2","g3"], leadInvestigatorId: "host", activePlayerId: "host", players: [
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
  return unwrap(executeCommand(state, "host", { type: "ADVANCE_MYTHOS" }, rules, context()));
}
function choose(state: GameState, rules: GameContent, option = "asset_whiskey", owner = "guest") {
  expect(state.pendingDecision).toBeDefined();
  return executeCommand(state, owner, { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: [option] }, rules, context());
}
const restore = (state: GameState): GameState => JSON.parse(JSON.stringify(state));

describe("Torn Asunder Bandages prevention", () => {
  it.each([["asset_bandages",4],["asset_bandages:prevent-1",3],["skip",2]] as const)("resolves %s privately and completes each seat once", (option, health) => {
    const {state,rules}=fixture(); const original=restore(state); const first=start(state,rules);
    expect(first.pendingDecision).toMatchObject({playerId:"guest",continuation:"mythos_damage_prevention"});
    expect(first.pendingDecision?.prompt).toContain("Torn Asunder");
    expect(first.pendingDecision?.optionIds).not.toContain("asset_whiskey");
    expect(first.players[0]).toMatchObject({health:5,sanity:4,clues:2});
    expect(first.pendingMythosDamage?.remainingPlayerIds).toEqual(["guest"]);
    expect(projectStateForPlayer(first,"host").pendingDecision).not.toHaveProperty("optionIds");
    expect(projectStateForPlayer(first,"host")).not.toHaveProperty("privateState");
    expect(choose(first,rules,option,"host")).toMatchObject({ok:false,error:{code:"NOT_DECISION_OWNER"}});
    let next=unwrap(choose(restore(first),rules,option));
    if(option==="skip") { expect(next.pendingDecision?.playerId).toBe("guest");next=unwrap(choose(restore(next),rules,"skip")); }
    expect(next.players[0]).toMatchObject({health,sanity:4,clues:2});
    expect(next.players[1]).toMatchObject({health:2,sanity:4});
    expect(next.privateState.tornAsunderLoss).toBeUndefined();expect(next.pendingMythosDamage).toBeUndefined();
    expect(next.replacementWindow).toBe(true);expect(next.currentMythosCardId).toBeUndefined();
    expect(next.assetDiscardIds).toEqual(option==="skip"?[]:["asset_bandages"]);
    expect(choose({...next,pendingDecision:first.pendingDecision},rules,option).ok).toBe(false);
    expect(state).toEqual(original);
  });
  it("clears loss before defeat and resumes remaining seat with a fresh reaction",()=>{
    const {state,rules}=fixture();state.players[0]!.health=1;
    const first=start(state,rules);const dead=unwrap(choose(restore(first),rules,"skip"));
    expect(dead.pendingDefeat?.causes).toEqual(["health"]);expect(dead.privateState.tornAsunderLoss).toBeUndefined();
    const next=unwrap(executeCommand(restore(dead),"host",{type:"RESOLVE_DEFEAT",cityId:"arkham",cause:"health",leadPlayerId:"guest"},rules,context()));
    expect(next.players[1]?.health).toBe(5);expect(next.pendingDecision?.playerId).toBe("guest");
    const done=unwrap(choose(restore(next),rules,"asset_bandages"));expect(done.players[1]?.health).toBe(4);expect(done.replacementWindow).toBe(true);
  });
  it("allows prevention before lethal loss",()=>{
    const {state,rules}=fixture();state.players[0]!.health=2;const next=unwrap(choose(start(state,rules),rules,"asset_bandages"));
    expect(next.players[0]?.health).toBe(1);expect(next.pendingDefeat).toBeUndefined();
  });
  it.each(["remote","defeated","eliminated"])("excludes %s source",mode=>{
    const {state,rules}=fixture();if(mode==="remote")state.players[1]!.locationId="london";else state.players[1]![mode]=true;
    const next=start(state,rules);expect(next.players[0]?.health).toBe(2);expect(next.privateState.tornAsunderLoss?.playerId).not.toBe("host");
  });
  it.each(["moved","missing","duplicate","substituted","card","lifecycle","amount","recipient"])("rejects restored %s even on decline",mode=>{
    const {state,rules}=fixture();const first=restore(start(state,rules));expect(first.pendingDecision?.continuation).toBe("mythos_damage_prevention");
    if(mode==="moved")first.players[1]!.locationId="london";
    if(mode==="missing")first.players[1]!.assetIds=[];
    if(mode==="duplicate")first.assetDiscardIds.push("asset_bandages");
    if(mode==="substituted"){first.players[1]!.assetIds=["asset_whiskey"];first.pendingDecision!.optionIds=["asset_whiskey","skip"];}
    if(mode==="card")first.currentMythosCardId="another";
    if(mode==="lifecycle")first.pendingMythosDamage=undefined;
    if(mode==="amount")first.privateState.tornAsunderLoss!.healthLoss=4;
    if(mode==="recipient")first.privateState.tornAsunderLoss!.playerId="guest";
    const original=restore(first);expect(choose(first,rules,"skip").ok).toBe(false);expect(first).toEqual(original);
  });
  it("advances Omen without prevention when no Gate matches",()=>{
    const {state,rules}=fixture();state.omen=0;const next=start(state,rules);expect(next.omen).toBe(1);expect(next.players[0]?.health).toBe(5);expect(next.pendingDecision).toBeUndefined();
  });
  it("retains conservative group awakening preflight",()=>{
    const {state,rules}=fixture();state.ancientOneId="cthulhu";state.doom=1;state.players[0]!.health=1;
    expect(executeCommand(state,"host",{type:"ADVANCE_MYTHOS"},rules,context())).toMatchObject({ok:false,error:{code:"AWAKENING_UNSUPPORTED"}});
  });
});
