import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { describe, expect, it } from "vitest";
import {
  createLobby,
  createDeterministicEngineContext,
  executeCommand,
  projectPublicState,
  type GameContent,
  type GameState,
  type CommandResult,
} from "../src/index.js";

function content(): GameContent {
  return {
    map: {
      adjacentLocationIds: {},
      routes: [],
      locationTypes: { arkham: "city", london: "city" },
    },
    investigators: {
      jim_culver: {
        startingLocationId: "arkham",
        health: 7,
        sanity: 5,
        startingAssetIds: [],
        skills: { influence: 2, lore: 2, observation: 2, strength: 2, will: 2 },
      },
    },
    artifacts: baseGameArtifacts,
    assets: [
      {
        id: "gun",
        value: 1,
        name: "Gun",
        traits: ["item", "weapon"],
        engineEffects: [],
        nonCombatEncounterSupport: "irrelevant",
      },
    ],
    conditions: [1, 2, 3].map((n) => ({
      id: `condition_detained_0${n}`,
      kind: "detained",
      trait: "restriction",
    })),
    mysteryIdsByAncientOne: {},
    mysteryTargetsById: {},
    clues: [1, 2, 3, 4].map((n) => ({ id: `clue${n}`, locationId: "arkham" })),
    mythosCards: [
      {
        id: "mythos_yellow_15",
        color: "yellow",
        icons: [
          { type: "advance_omen" },
          { type: "resolve_reckoning" },
          { type: "spawn_gates" },
        ],
        effect: { type: "each_city_weapon_investigator_arrests" },
      },
    ],
  };
}
function fixture(): GameState {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, {
    phase: "mythos",
    stateVersion: 7,
    leadInvestigatorId: "host",
    activePlayerId: "guest",
    ancientOneId: "azathoth",
    doom: 8,
    currentMythosCardId: "mythos_yellow_15",
    currentMythosIconIndex: 3,
    actionsRemaining: 0,
  });
  s.players.forEach((p) =>
    Object.assign(p, {
      investigatorId: "jim_culver",
      locationId: "arkham",
      health: 7,
      sanity: 5,
      assetIds: [],
      conditionIds: [],
    }),
  );
  s.privateState.tokenPoolById = {
    clues: ["clue1", "clue2", "clue3", "clue4"],
    "held_clues:host": [],
    "held_clues:guest": [],
    clue_discard: [],
  };
  s.privateState.deckOrderById.mythos = [];
  s.privateState.deckOrderById.assets = ["spare"];
  s.players[0]!.assetIds = ["gun"];
  s.privateState.tokenPoolById["condition:detained"] = [
    "condition_detained_01",
    "condition_detained_02",
    "condition_detained_03",
  ];
  s.turnNumber=1; s.privateState.silverKey={schemaVersion:1,round:1};
  s.players[0]!.artifactIds=["artifact_the_silver_key"];
  s.privateState.deckOrderById.artifacts=baseGameArtifacts.filter(c=>c.id!=="artifact_the_silver_key").map(c=>c.id);
  return s;
}
function ctx(dice = [5, 6]) {
  return createDeterministicEngineContext({
    dice,
    tokenIndexes: [0, 0, 0, 0],
    shuffleIndexes: [0, 0, 0],
    ids: ["test", "decision", "reroll-decision", "next"],
  });
}
function run(s: GameState, c = content(), random = ctx(), actor = "host") {
  return executeCommand(s, actor, { type: "ADVANCE_MYTHOS" }, c, random);
}
function accepted(r: CommandResult) {
  if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`);
  return r;
}
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
function resolve(
  s: GameState,
  selections: string[],
  c = content(),
  random = ctx(),
  actor = "host",
) {
  return executeCommand(
    s,
    actor,
    {
      type: "RESOLVE_DECISION",
      decisionId: s.pendingDecision!.id,
      selectedOptionIds: selections,
    },
    c,
    random,
  );
}

describe("Silver Key Arrests",()=>{
  it("offers zero-Clue discount and completes original seat exactly once after JSON",()=>{
    const rolled=accepted(run(fixture(),content(),ctx([1,1]))).state;
    expect(rolled.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    const done=accepted(resolve(json(rolled),["silver-key-discount:0"],content(),ctx([6])));
    expect(done.events.filter(e=>e.type==="ARTIFACT_CLUE_DISCOUNT_USED")).toHaveLength(1);
    expect(done.state.players[0]!.assetIds).toEqual(["gun"]);
    expect(done.state.players[0]!.conditionIds).toEqual([]);
    expect(done.state.privateState.tokenPoolById.clue_discard).toEqual([]);
    expect(done.state.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(done.state.currentMythosCardId).toBeUndefined();
    expect(done.state.privateState.silverKeyArrests).toBeUndefined();
    expect(executeCommand(done.state,"host",{type:"RESOLVE_DECISION",decisionId:rolled.pendingDecision!.id,selectedOptionIds:[]},content(),ctx()).ok).toBe(false);
  });
  it("retains spent usage through failed reroll, Weapon discard, Mark refusal and next seat",()=>{
    const c=content(),s=fixture();c.investigators.mark_harrigan={...c.investigators.jim_culver!};s.players[0]!.investigatorId="mark_harrigan";
    c.assets.push({...c.assets[0]!,id:"gun2"});s.players[1]!.assetIds=["gun2"];
    const rolled=accepted(run(s,c,ctx([1,1]))).state;
    const used=accepted(resolve(json(rolled),["silver-key-discount:0"],c,ctx([1]))).state;
    expect(used.privateState.arrests!.stage).toBe("discard");
    expect(used.privateState.silverKey!.discountUsedRound).toBe(1);
    const mark=accepted(resolve(json(used),["gun"],c)).state;
    expect(mark.privateState.arrests!.stage).toBe("detained");expect(mark.players[0]!.assetIds).toEqual([]);
    const next=accepted(resolve(json(mark),["refuse"],c,ctx([1,1]))).state;
    expect(next.privateState.arrests!.currentPlayerId).toBe("guest");expect(next.privateState.arrests!.stage).toBe("discard");
    expect(next.privateState.silverKey!.discountUsedRound).toBe(1);expect(next.players[0]!.conditionIds).toEqual([]);
    const done=accepted(resolve(json(next),["gun2"],c,ctx(),"guest")).state;
    expect(done.players[1]!.conditionIds).toEqual(["condition_detained_01"]);expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(done.privateState.silverKeyArrests).toBeUndefined();
  });
  it("rejects tampering at test, discard and Mark stages including decline before RNG",()=>{
    for(const stage of ["test","discard","detained"]){
      const c=content(),s=fixture();c.investigators.mark_harrigan={...c.investigators.jim_culver!};s.players[0]!.investigatorId="mark_harrigan";
      let valid=accepted(run(s,c,ctx([1,1]))).state;
      if(stage!=="test")valid=accepted(resolve(valid,["silver-key-discount:0"],c,ctx([1]))).state;
      if(stage==="detained")valid=accepted(resolve(valid,["gun"],c)).state;
      for(const mutate of [
        (s:GameState)=>{delete s.privateState.silverKeyArrests;},
        (s:GameState)=>{delete s.privateState.arrests;delete s.activeTest;delete s.privateState.silverKeyArrests;},
        (s:GameState)=>{s.privateState.silverKey!.discountUsedRound=stage==="test"?1:undefined;},
        (s:GameState)=>{s.players[0]!.artifactIds=[];s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");},
        (s:GameState)=>{s.pendingDecision!.optionLabels={};},
        (s:GameState)=>{s.leadInvestigatorId="guest";},
        (s:GameState)=>{s.privateState.tokenPoolById.clues!.reverse();},
      ]){
        const bad=json(valid);mutate(bad);const before=json(bad),rng=ctx([4]);
        const choice=stage==="test"?[]:[stage==="discard"?"gun":"refuse"];
        expect(resolve(bad,choice,c,rng).ok).toBe(false);expect(bad).toEqual(before);expect(rng.rollDie()).toBe(4);
      }
    }
  });
  it("keeps paid and decline alternatives and owner-only projection",()=>{
    const s=fixture();s.players[0]!.clues=1;s.privateState.tokenPoolById["held_clues:host"]=[s.privateState.tokenPoolById.clues!.shift()!];
    const rolled=accepted(run(s,content(),ctx([1,1]))).state;
    expect(rolled.pendingDecision!.optionIds).toContain("die-0");expect(rolled.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    expect(resolve(rolled,[],content(),ctx(),"guest").ok).toBe(false);
    expect(JSON.stringify(projectPublicState(rolled))).not.toMatch(/silverKeyArrests|silver-key-discount|held_clues/);
    const paid=accepted(resolve(rolled,["die-0"],content(),ctx([1]))).state;
    expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);expect(paid.privateState.silverKey!.discountUsedRound).toBeUndefined();
    const declined=accepted(resolve(paid,[])).state;expect(declined.privateState.arrests!.stage).toBe("discard");expect(declined.privateState.silverKey!.discountUsedRound).toBeUndefined();
  });
  it("binds source absence and guards invalid source and original Trish pool before RNG",()=>{
    const c=content(),s=fixture();s.players[0]!.clues=1;s.privateState.tokenPoolById["held_clues:host"]=[s.privateState.tokenPoolById.clues!.shift()!];
    s.players[0]!.artifactIds=[];s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
    const rolled=accepted(run(s,c,ctx([1,1]))).state;
    const bad=json(rolled);bad.players[0]!.artifactIds=["artifact_the_silver_key"];bad.privateState.deckOrderById.artifacts=bad.privateState.deckOrderById.artifacts!.filter(id=>id!=="artifact_the_silver_key");
    expect(resolve(bad,[],c).ok).toBe(false);
    for(const mode of ["duplicate","definition","trish"]){
      const s=fixture(),c=content();
      if(mode==="duplicate")s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
      if(mode==="definition"){c.artifacts=structuredClone(baseGameArtifacts);c.artifacts.find(c=>c.id==="artifact_the_silver_key")!.traits=["item"];}
      if(mode==="trish")s.players[1]!.investigatorId="trish_scarborough";
      const rng=ctx([4]);expect(run(s,c,rng).ok).toBe(false);expect(rng.rollDie()).toBe(4);
    }
    const one=fixture();c.investigators.jim_culver!.skills.influence=1;one.players[1]!.investigatorId="trish_scarborough";
    expect(accepted(run(one,c,ctx([1]))).state.pendingDecision!.optionIds).toContain("silver-key-discount:0");
  });
  it("keeps spent usage and original discard when later Detained draw fails, then retries once",()=>{
    const c=content(),rolled=accepted(run(fixture(),c,ctx([1,1]))).state;
    const used=accepted(resolve(rolled,["silver-key-discount:0"],c,ctx([1]))).state;
    const before=json(used),rng=createDeterministicEngineContext({tokenIndexes:[99]});
    expect(resolve(used,["gun"],c,rng).ok).toBe(false);expect(used).toEqual(before);
    expect(used.privateState.silverKey!.discountUsedRound).toBe(1);
    const done=accepted(resolve(json(used),["gun"],c)).state;
    expect(done.players[0]!.assetIds).toEqual([]);expect(done.assetDiscardIds).toEqual(["gun"]);
    expect(done.players[0]!.conditionIds).toEqual(["condition_detained_01"]);expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  });
  it("honors shared spent ledger and condition success thresholds without free reroll re-offer",()=>{
    const spent=fixture();spent.privateState.silverKey!.discountUsedRound=1;
    const fail=accepted(run(spent,content(),ctx([1,1]))).state;
    expect(fail.privateState.arrests!.stage).toBe("discard");expect(fail.activeTest).toBeUndefined();
    for(const threshold of [4,6]){
      const c=content(),s=fixture(),id=threshold===4?"condition_blessed_01":"condition_cursed_01";
      c.conditions!.push({id,kind:threshold===4?"blessed":"cursed"});s.players[0]!.conditionIds=[id];
      const rolled=accepted(run(s,c,ctx([1,1]))).state;expect(rolled.activeTest!.successThreshold).toBe(threshold);
      const done=accepted(resolve(json(rolled),["silver-key-discount:0"],c,ctx([threshold]))).state;
      expect(done.players[0]!.assetIds).toEqual(["gun"]);expect(done.players[0]!.conditionIds).toEqual([id]);
      expect(done.pendingDecision).toBeUndefined();expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
    }
  });

});
