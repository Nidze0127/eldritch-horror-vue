import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { describe, expect, it } from "vitest";
import { createDeterministicEngineContext, executeCommand, projectStateForPlayer, type GameContent, type GameState, type CommandResult } from "../src/index.js";

function fixture() {
  const rules: GameContent = {
    map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city", london: "city" } },
    investigators: { jim_culver: { startingLocationId: "arkham", health: 5, sanity: 4, skills: { lore: 3, influence: 3, observation: 2, strength: 2, will: 3 }, startingAssetIds: [], startingClues: 0 } },
    assets: [
      { id: "asset_whiskey", name: "Whiskey", cost: 1, nonCombatEncounterSupport: "sanity_prevention", engineEffects: [{ type: "discard_prevent_sanity_loss", amount: 2 }] },
      { id: "asset_bandages", name: "Bandages", cost: 1, nonCombatEncounterSupport: "health_prevention", engineEffects: [{ type: "discard_prevent_health_loss", amount: 2 }] },
    ], monsters: [{ id: "monster_test", type: "normal", horrorCheck: {modifier:0,damage:2}, damageCheck: {modifier:0,damage:2}, toughness: {base:1,perInvestigator:0} }], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  };
  const state: GameState = { stateVersion:4, phase:"encounter", ancientOneId:"azathoth", doom:8, omen:0, activeGateIds:[], leadInvestigatorId:"host", activePlayerId:"host",
    players:[{id:"host",investigatorId:"jim_culver",locationId:"arkham",health:5,sanity:4,assetIds:[],clues:0,conditionIds:[],skillImprovements:{}},
      {id:"guest",investigatorId:"jim_culver",locationId:"arkham",health:5,sanity:4,assetIds:["asset_whiskey","asset_bandages"],clues:0,conditionIds:[],skillImprovements:{}}],
    turnNumber:1,actionsRemaining:0,performedActions:[],monsters:[{id:"m1",monsterId:"monster_test",locationId:"arkham",damage:0}],monsterLocationIds:["arkham"],reserveAssetIds:[],assetDiscardIds:[],mysteryProgress:0,mysteryTarget:0,completedMysteryIds:[],privateState:{deckOrderById:{assets:[]},tokenPoolById:{monsters:[]}} };
  return {state,rules};
}
const ctx=(dice:number[]=[])=>createDeterministicEngineContext({dice,ids:["d1","d2","d3"]});
const restore=(state:GameState):GameState=>JSON.parse(JSON.stringify(state));
function unwrap(result:CommandResult):GameState { if(!result.ok)throw new Error(result.error.code+": "+result.error.message);return result.state; }
function start(state:GameState,rules:GameContent,dice=[1,1,1]) { return unwrap(executeCommand(state,"host",{type:"FIGHT_MONSTER",monsterInstanceId:"m1"},rules,ctx(dice))); }
function choose(state:GameState,rules:GameContent,option:string,dice:number[]=[],owner="guest") { return executeCommand(state,owner,{type:"RESOLVE_DECISION",decisionId:state.pendingDecision!.id,selectedOptionIds:[option]},rules,ctx(dice)); }

const ruby = "artifact_ruby_of_rlyeh";
function setup() {
  const f = fixture(); f.rules.artifacts = structuredClone(baseGameArtifacts);
  f.state.players[0]!.artifactIds = [ruby];
  f.state.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== ruby).map(c => c.id);
  return f;
}
describe("standard board combat held Artifacts", () => {
  it("completes with unique canonical Ruby, retaining its action usage and physical card", () => {
    const {state,rules}=setup(); state.usedArtifactActionIds=[ruby];
    const horror=start(state,rules);
    const health=unwrap(choose(restore(horror),rules,"asset_whiskey",[5,1]));
    const done=unwrap(choose(restore(health),rules,"asset_bandages"));
    expect(done.players[0]!.artifactIds).toEqual([ruby]); expect(done.usedArtifactActionIds).toEqual([ruby]);
    expect(done.monsters).toEqual([]); expect(done.privateState.tokenPoolById.monsters).toEqual(["monster_test"]);
  });
  it.each(["artifact_grotesque_statue","artifact_unknown","artifact_ttka_halot"])("rejects held %s before Horror RNG", id => {
    const {state,rules}=setup(); state.players[0]!.artifactIds=[id]; const before=restore(state);
    expect(executeCommand(state,"host",{type:"FIGHT_MONSTER",monsterInstanceId:"m1"},rules,ctx())).toMatchObject({ok:false,error:{code:"MONSTER_EFFECT_UNSUPPORTED"}});
    expect(state).toEqual(before);
  });
  it.each(["deck","holder","defeated","catalog","descriptor","extra"])("rejects inconsistent Ruby %s before RNG", mode => {
    const {state,rules}=setup();
    if(mode==="deck")state.privateState.deckOrderById.artifacts!.push(ruby);
    if(mode==="holder")state.players[1]!.artifactIds=[ruby];
    if(mode==="defeated")state.defeatedInvestigators=[{investigatorId:"jim_culver",locationId:"arkham",cause:"health",assetIds:[],artifactIds:[ruby],clues:0,travelTickets:[]}];
    if(mode==="catalog")rules.artifacts!.push(structuredClone(rules.artifacts!.find(c=>c.id===ruby)!));
    if(mode==="descriptor")rules.artifacts!.find(c=>c.id===ruby)!.engineEffects=[];
    if(mode==="extra")rules.artifacts!.find(c=>c.id===ruby)!.engineEffects.push({type:"action_phase_spend_sanity_extra_action",sanityCost:1,amount:1});
    expect(executeCommand(state,"host",{type:"FIGHT_MONSTER",monsterInstanceId:"m1"},rules,ctx())).toMatchObject({ok:false,error:{code:"MONSTER_EFFECT_UNSUPPORTED"}});
  });
  it.each(["horror","strength"])("rejects restored %s decline after unsupported Artifact substitution", stage => {
    const {state,rules}=setup(); let paused=start(state,rules);
    if(stage==="strength")paused=unwrap(choose(paused,rules,"asset_whiskey",[5,1]));
    paused=restore(paused); paused.players[0]!.artifactIds=["artifact_grotesque_statue"];
    const before=restore(paused); expect(choose(paused,rules,"skip").ok).toBe(false); expect(paused).toEqual(before);
  });
  it("rejects a restored duplicate Ruby even on decline",()=>{
    const {state,rules}=setup(); const paused=restore(start(state,rules));
    paused.privateState.deckOrderById.artifacts!.push(ruby);
    expect(choose(paused,rules,"skip").ok).toBe(false);
  });
});
