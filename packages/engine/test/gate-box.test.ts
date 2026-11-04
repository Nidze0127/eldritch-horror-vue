import { otherWorldGateBoxBonus, hasGateBoxDefinition } from "../src/gate-box.js";
import { supportsEncounterArtifacts } from "../src/encounter-assets.js";
import { validateSpellTestApplicability } from "../src/spell-test-assets.js";
import { castingState, castingContent, castingContext } from "./spell-casting-fixtures.js";
import { baseGameMonsters } from "../../content/src/monsters.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameOtherWorldEncounterRules } from "../../content/src/other-world-encounter-rules.js";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";
import { createDeterministicEngineContext, executeCommand, gainNamedArtifact, projectStateForPlayer, resolveLocationEncounter, resolveCombatEncounter, resolveOtherWorldEncounter, type GameContent, type GameState } from "../src/index.js";

const ids = ["encounter_other_world_02", "encounter_other_world_01", "encounter_other_world_04", "encounter_other_world_03", "encounter_other_world_05", "encounter_other_world_07", "encounter_other_world_08", "encounter_other_world_09", "encounter_other_world_10", "encounter_other_world_11", "encounter_other_world_12", "encounter_other_world_13", "encounter_other_world_14", "encounter_other_world_15", "encounter_other_world_16", "encounter_other_world_17", "encounter_other_world_18", "encounter_other_world_19", "encounter_other_world_21", "encounter_other_world_23"];
const box = "artifact_gate_box";
const content: GameContent = {
  artifacts: baseGameArtifacts.filter(card => card.id === box),
  otherWorldEncounters: baseGameOtherWorldEncounterRules, otherWorldEncounterIds: ids,
  conditions: [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }, { id: "condition_paranoia_02", kind: "paranoia", trait: "madness" }, { id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }, { id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }],
  gates: [{ id: "gate_arkham", locationId: "arkham", omenSymbol: "eclipse" }, { id: "gate_london", locationId: "london", omenSymbol: "constellation" }],
  clues: [{ id: "clue_a", locationId: "arkham" }, { id: "clue_b", locationId: "london" }, { id: "clue_c", locationId: "rome" }],
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city", london: "city" } },
  investigators: { fixture_investigator: { startingLocationId: "arkham", health: 7, sanity: 5, skills: { lore: 1, influence: 1, observation: 1, strength: 1, will: 2 }, startingAssetIds: [], startingClues: 0 } },
  assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
};
function state(clues = 0): GameState {
  return {
    stateVersion: 2, phase: "encounter", activePlayerId: "host", leadInvestigatorId: "host", ancientOneId: "azathoth", doom: 15, omen: 0, turnNumber: 1,
    players: [{ id: "host", investigatorId: "fixture_investigator", locationId: "arkham", health: 7, sanity: 5, maxHealth: 7, maxSanity: 5, assetIds: [], artifactIds: [box], clues, skillImprovements: {} }, { id: "guest", locationId: "london", assetIds: [], clues: 0, skillImprovements: {} }],
    actionsRemaining: 0, performedActions: [], monsterLocationIds: [], reserveAssetIds: [], assetDiscardIds: [], mysteryProgress: 0, mysteryTarget: 0, completedMysteryIds: [],
    activeGateIds: ["gate_arkham"], discardedGateIds: [],
    privateState: { deckOrderById: { artifacts: [], "encounter:other_world": [...ids], gates: ["gate_london"] }, tokenPoolById: { "condition:paranoia": ["condition_paranoia_01", "condition_paranoia_02"], clues: clues ? ["clue_b", "clue_c"] : ["clue_a", "clue_b", "clue_c"], clue_discard: [], "held_clues:host": clues ? ["clue_a"] : [], "held_clues:guest": [] } },
  };
}
const rng = (dice: number[]) => createDeterministicEngineContext({ dice, shuffleIndexes: [0,0,0], tokenIndexes: [0, 0], ids: ["test", "decision", "later", "next"] });

function ok(result: ReturnType<typeof resolveOtherWorldEncounter>) {
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result;
}
function choose(before: GameState, dice: number[] = [], owner = "host") {
  return executeCommand(JSON.parse(JSON.stringify(before)), owner, { type: "RESOLVE_DECISION", decisionId: before.pendingDecision!.id, selectedOptionIds: [] }, content, rng(dice));
}
describe("Gate Box complete passive", () => {
  it.each(["host", "guest"])("adds a die for same-space %s holder", owner => {
    const before = state(1);
    before.players[0]!.artifactIds = owner === "host" ? [box] : [];
    before.players[1]!.artifactIds = owner === "guest" ? [box] : [];
    before.players[1]!.locationId = "arkham";
    const result = ok(resolveOtherWorldEncounter(before,"host","gate_arkham",content,rng([6,1])));
    expect(result.state.activeTest).toMatchObject({dicePool:2,dice:[6,1]});
  });
  it("awards the holder a physical Clue on closure before the next two-die test", () => {
    const initial = ok(resolveOtherWorldEncounter(state(1),"host","gate_arkham",content,rng([6,1])));
    const result = ok(choose(initial.state,[6,1]));
    expect(result.state.players[0]!.clues).toBe(2);
    expect(result.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue_a","clue_b"]);
    expect(result.state.activeGateIds).toEqual([]);
    expect(result.state.activeTest).toMatchObject({dicePool:2});
    expect(JSON.stringify(projectStateForPlayer(result.state,"guest"))).not.toContain("gateBoxBinding");
  });

  it.each(["remote","defeated","eliminated"])("ignores %s holder", kind => {
    const before = state(1); before.players[0]!.artifactIds=[]; before.players[1]!.artifactIds=[box];
    if(kind!=="remote") before.players[1]!.locationId="arkham";
    if(kind==="defeated") before.players[1]!.defeated=true;
    if(kind==="eliminated") before.players[1]!.eliminated=true;
    const result=ok(resolveOtherWorldEncounter(before,"host","gate_arkham",content,rng([1,6,6])));
    expect(result.events.find(e=>e.type==="TEST_ROLLED")).toMatchObject({dice:[1]});
    expect(result.state.players[0]!.clues).toBe(1);
  });
  it("does not give the colleague holder a closure Clue",()=>{
    const before=state(1); before.players[0]!.artifactIds=[];before.players[1]!.artifactIds=[box];before.players[1]!.locationId="arkham";
    const first=ok(resolveOtherWorldEncounter(before,"host","gate_arkham",content,rng([6,1])));
    const next=ok(choose(first.state,[6,1]));expect(next.state.players.map(p=>p.clues)).toEqual([1,0]);
  });
  it.each(["insert","remove","location","definition","duplicate","missing"])("rejects restored %s before RNG", kind=>{
    const initial=state(1); if(kind==="insert"){initial.players[0]!.artifactIds=[];initial.privateState.deckOrderById.artifacts=[box];}
    const before=ok(resolveOtherWorldEncounter(initial,"host","gate_arkham",content,rng([6,1]))).state;
    const rules=structuredClone(content);
    if(kind==="insert"){before.privateState.deckOrderById.artifacts=[];before.players[1]!.artifactIds=[box];}
    if(kind==="remove"){before.players[0]!.artifactIds=[];before.privateState.deckOrderById.artifacts=[box];}
    if(kind==="location")before.players[1]!.locationId="arkham";
    if(kind==="definition") (rules.artifacts![0]!.engineEffects![0] as unknown as {dice:number}).dice=2;
    if(kind==="duplicate")before.privateState.deckOrderById.artifacts=[box];
    if(kind==="missing")delete before.pendingLocationEncounter!.gateBoxBinding;
    const snapshot=structuredClone(before);
    expect(executeCommand(before,"host",{type:"RESOLVE_DECISION",decisionId:before.pendingDecision!.id,selectedOptionIds:[]},rules,rng([])).ok).toBe(false);
    expect(before).toEqual(snapshot);
  });
  it("rejects duplicate supply at entry even when remote",()=>{
    const before=state();before.players[0]!.artifactIds=[];before.players[1]!.artifactIds=[box];before.privateState.deckOrderById.artifacts=[box];
    expect(resolveOtherWorldEncounter(before,"host","gate_arkham",content,rng([6,6,6])).ok).toBe(false);
  });

  it("retains the rolled pool on reroll and owner-only JSON resume",()=>{
    const before=state(1);before.players[0]!.clues=2;before.privateState.tokenPoolById["held_clues:host"]!.push("clue_b");before.privateState.tokenPoolById.clues=["clue_c"];
    const initial=ok(resolveOtherWorldEncounter(before,"host","gate_arkham",content,rng([1,1]))).state;
    expect(choose(initial,[],"guest")).toMatchObject({ok:false,error:{code:"NOT_DECISION_OWNER"}});
    const id=initial.pendingDecision!.optionIds[0]!;
    const result=ok(executeCommand(initial,"host",{type:"RESOLVE_DECISION",decisionId:initial.pendingDecision!.id,selectedOptionIds:[id]},content,rng([6,1])));
    expect(result.state.activeTest).toMatchObject({dicePool:2});
    expect(result.state.activeTest!.dice).toHaveLength(2);
  });
  it("trusted Item discard removes both later dice and closure reward",()=>{
    const rules=structuredClone(content);
    rules.artifacts=baseGameArtifacts.filter(c=>c.id===box || c.id==="artifact_pallid_mask");
    rules.otherWorldEncounters!.find(c=>c.id==="encounter_other_world_02")!.sections.initial={kind:"sequence",steps:[{kind:"effects",effects:[{kind:"discard",target:"item"}]},{kind:"test",skill:"lore",modifier:0,pass:{kind:"effects",effects:[{kind:"close_encountered_gate"}]},fail:{kind:"effects",effects:[]}}]};
    const before=state(1);before.players[0]!.artifactIds!.push("artifact_pallid_mask");
    const first=ok(resolveOtherWorldEncounter(before,"host","gate_arkham",rules,rng([]))).state;
    const next=ok(executeCommand(JSON.parse(JSON.stringify(first)),"host",{type:"RESOLVE_DECISION",decisionId:first.pendingDecision!.id,selectedOptionIds:[box]},rules,rng([6]))).state;
    expect(next.players[0]!.artifactIds).toEqual(["artifact_pallid_mask"]);expect(next.activeTest!.dicePool).toBe(1);
    const done=ok(executeCommand(JSON.parse(JSON.stringify(next)),"host",{type:"RESOLVE_DECISION",decisionId:next.pendingDecision!.id,selectedOptionIds:[]},rules,rng([]))).state;
    expect(done.activeGateIds).toEqual([]);expect(done.players[0]!.clues).toBe(1);
  });
  it.each(["invalid","empty","recycle"])("physical closure reward supply %s",kind=>{
    const before=state(1);
    if(kind==="invalid")before.privateState.tokenPoolById["held_clues:host"]=[];
    if(kind==="empty"){before.privateState.tokenPoolById.clues=[];before.players[1]!.clues=2;before.privateState.tokenPoolById["held_clues:guest"]=["clue_b","clue_c"];}
    if(kind==="recycle"){before.privateState.tokenPoolById.clues=[];before.privateState.tokenPoolById.clue_discard=["clue_b","clue_c"];}
    const first=resolveOtherWorldEncounter(before,"host","gate_arkham",content,rng([6,1]));
    if(kind==="invalid"){expect(first.ok).toBe(false);return;}
    const next=ok(choose(ok(first).state,[1,1])).state;
    expect(next.players[0]!.clues).toBe(kind==="empty"?1:2);
    expect(next.activeGateIds).toEqual([]);
  });
  it("bad reward token rolls back Gate, state, events and deterministic dice",()=>{
    const first=ok(resolveOtherWorldEncounter(state(1),"host","gate_arkham",content,rng([6,1]))).state;
    const snapshot=structuredClone(first), context=rng([6,1]);
    const broken={...context,drawToken:()=>({token:"bogus",remaining:[]})};
    expect(executeCommand(first,"host",{type:"RESOLVE_DECISION",decisionId:first.pendingDecision!.id,selectedOptionIds:[]},content,broken).ok).toBe(false);
    expect(first).toEqual(snapshot);expect(context.rollDie()).toBe(6);
  });
  it("named gain conserves the card and gives no on-gain Clue",()=>{
    const before=state();before.players[0]!.artifactIds=[];before.privateState.deckOrderById.artifacts=[box];
    const after=ok(gainNamedArtifact(before,"host",box,content,rng([]))).state;
    expect(after.players[0]!.artifactIds).toEqual([box]);expect(after.players[0]!.clues).toBe(0);expect(after.privateState.deckOrderById.artifacts).toEqual([]);
  });
  it.each(["USE_ARTIFACT_ABILITY","USE_ARTIFACT_ACTION"] as const)("passive cannot authorize %s",type=>{
    const before=state();before.phase="action";before.actionsRemaining=2;
    expect(executeCommand(before,"host",{type,artifactId:box},content,rng([])).ok).toBe(false);
  });

  it.each(["location","research_cthulhu","combat","action","spell"])("does not add dice outside Other World: %s",scope=>{
    const before=state();
    if(scope==="location" || scope==="research_cthulhu") before.pendingLocationEncounter={playerId:"host",cardId:"card",deck:scope,queue:[],dice:[],successes:0};
    expect(otherWorldGateBoxBonus(before,before.players[0]!,content)).toBe(0);
    expect(supportsEncounterArtifacts(before,before.players[0]!,content,[])).toBe(true);
    if(scope==="spell") expect(validateSpellTestApplicability(before,"host",content)).toBeUndefined();
  });
  it.each(["traits","extra","value","catalog"])("rejects malformed descriptor %s before rolling",kind=>{
    const rules=structuredClone(content);
    if(kind==="traits")rules.artifacts![0]!.traits=["item"];
    if(kind==="extra")Object.assign(rules.artifacts![0]!.engineEffects![0]!,{unexpected:true});
    if(kind==="value")Object.assign(rules.artifacts![0]!.engineEffects![0]!,{clues:2});
    if(kind==="catalog")rules.artifacts=[...rules.artifacts!,rules.artifacts![0]!];
    expect(hasGateBoxDefinition(rules)).toBe(false);
    const context=rng([6,1]);expect(resolveOtherWorldEncounter(state(),"host","gate_arkham",rules,context).ok).toBe(false);expect(context.rollDie()).toBe(6);
  });
  it("direct exported resolver cannot repair a substituted restored source",()=>{
    const before=ok(resolveOtherWorldEncounter(state(1),"host","gate_arkham",content,rng([6,1]))).state;
    delete before.pendingLocationEncounter!.gateBoxBinding;
    const snapshot=structuredClone(before);expect(resolveOtherWorldEncounter(before,"host","gate_arkham",content,rng([])).ok).toBe(false);expect(before).toEqual(snapshot);
  });

  it.each([false,true])("Puzzle Box acquires actual Gate Box without on-gain reward, recycle=%s",recycle=>{
    const before=state();before.phase="action";before.actionsRemaining=2;before.players[0]!.artifactIds=[];before.players[0]!.assetIds=["asset_puzzle_box"];
    before.privateState.deckOrderById.assets=baseGameAssets.filter(c=>c.id!=="asset_puzzle_box").map(c=>c.id);
    before.privateState.deckOrderById.artifacts=recycle?[]:[box];before.artifactDiscardIds=recycle?[box]:[];
    const rules={...content,assets:baseGameAssets};
    const paused=ok(executeCommand(before,"host",{type:"REST"},rules,rng([]))).state;
    const tested=ok(executeCommand(paused,"host",{type:"RESOLVE_DECISION",decisionId:paused.pendingDecision!.id,selectedOptionIds:["asset_puzzle_box:attempt"]},rules,rng([6]))).state;
    const after=tested.pendingDecision?ok(executeCommand(tested,"host",{type:"RESOLVE_DECISION",decisionId:tested.pendingDecision.id,selectedOptionIds:[]},rules,rng([]))).state:tested;
    expect(after.players[0]!.artifactIds).toEqual([box]);expect(after.players[0]!.clues).toBe(0);expect(after.assetDiscardIds).toContain("asset_puzzle_box");
  });
  it("does not repeat closure reward after restoring the following test",()=>{
    const first=ok(resolveOtherWorldEncounter(state(1),"host","gate_arkham",content,rng([6,1]))).state;
    const follow=ok(choose(first,[1,1])).state;
    const done=ok(choose(follow,[])).state;
    expect(done.players[0]!.clues).toBe(2);expect(done.discardedGateIds).toEqual(["gate_arkham"]);
  });
  it("invalid Clue recycle shuffle rolls back closure",()=>{
    const before=state(1);before.privateState.tokenPoolById.clues=[];before.privateState.tokenPoolById.clue_discard=["clue_b","clue_c"];
    const first=ok(resolveOtherWorldEncounter(before,"host","gate_arkham",content,rng([6,1]))).state;
    const snapshot=structuredClone(first), context=rng([6,1]);
    const result=executeCommand(first,"host",{type:"RESOLVE_DECISION",decisionId:first.pendingDecision!.id,selectedOptionIds:[]},content,{...context,shuffle:()=>[]});
    expect(result.ok).toBe(false);expect(first).toEqual(snapshot);expect(context.rollDie()).toBe(6);
  });

  it.each(["gate","clue"])("rejects a lossy %s recycle permutation atomically",kind=>{
    const before=state(1);
    if(kind==="gate"){before.privateState.deckOrderById.gates=[];before.discardedGateIds=["gate_london"];}
    else {before.privateState.tokenPoolById.clues=[];before.privateState.tokenPoolById.clue_discard=["clue_b","clue_c"];}
    const first=ok(resolveOtherWorldEncounter(before,"host","gate_arkham",content,rng([6,1]))).state;
    const snapshot=structuredClone(first), context=rng([6,1]);
    const result=executeCommand(first,"host",{type:"RESOLVE_DECISION",decisionId:first.pendingDecision!.id,selectedOptionIds:[]},content,{...context,shuffle:()=>kind==="gate"?[]:["clue_b"]});
    expect(result.ok).toBe(false);expect(first).toEqual(snapshot);expect(context.rollDie()).toBe(6);
  });

  it.each(["location","ambush","board"])("integrated %s rolls its original dice with Gate Box held",scope=>{
    const before=state();before.activeGateIds=[];before.privateState.deckOrderById.gates=["gate_arkham","gate_london"];
    before.privateState.deckOrderById["encounter:general"]=["encounter_general_01"];
    const empty={kind:"effects",effects:[]};
    const node=scope==="ambush"?{kind:"ambush",monsterId:"monster_deep_one",defeated:empty,notDefeated:empty}:{kind:"test",skill:"lore",modifier:0,pass:empty,fail:empty};
    const rules:GameContent={...content,monsters:baseGameMonsters,locationEncounters:[{id:"encounter_general_01",deck:"general",sections:{city:node}}]};
    const dice:number[]=[];const context={...rng([]),rollDie:()=>{dice.push(6);return 6;}};
    if(scope==="board") {before.monsters=[{id:"target",monsterId:"monster_deep_one",locationId:"arkham",damage:0}];before.monsterLocationIds=["arkham"];}
    const result=scope==="board"?resolveCombatEncounter(before,"host","target",rules,context):resolveLocationEncounter(before,"host","general",rules,context);
    expect(result.ok).toBe(true);
    // Lore 1, or Deep One Will 2 and Strength 1, each minimum one die.
    expect(dice.length).toBe(scope==="location"?1:3);
  });
  it("integrated Action Spell retains its printed Lore pool",()=>{
    const before=castingState();before.players[0]!.artifactIds=[box];before.privateState.deckOrderById.artifacts=[];
    const rules={...castingContent,artifacts:content.artifacts};const context=castingContext([6,6,6]);
    const result=ok(executeCommand(before,"host",{type:"CAST_SPELL",spellId:"spell_feed_the_mind"},rules,context));
    expect(result.events.find(e=>e.type==="TEST_ROLLED")).toMatchObject({dice:[6,6]});
  });
  it("integrated Tome Action retains the original Lore pool",()=>{
    const before=state();before.phase="action";before.actionsRemaining=2;before.players[0]!.artifactIds!.push("artifact_cultes_des_goules");
    const rules={...content,artifacts:baseGameArtifacts.filter(c=>[box,"artifact_cultes_des_goules"].includes(c.id))};
    const result=ok(executeCommand(before,"host",{type:"USE_ARTIFACT_ACTION",artifactId:"artifact_cultes_des_goules"},rules,rng([6])));
    expect(result.events.find(e=>e.type==="TEST_ROLLED")).toMatchObject({dice:[6]});
  });
});
