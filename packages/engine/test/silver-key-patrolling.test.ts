import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { describe, expect, it } from "vitest";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import {
  createLobby,
  createDeterministicEngineContext,
  executeCommand,
  projectPublicState,
  type GameState,
  type GameContent,
  type CommandResult,
} from "../src/index.js";
const source = "mythos_green_17",
  yellow = "mythos_yellow_01";
function content(): GameContent {
  return {
    map: {
      adjacentLocationIds: {},
      routes: [],
      locationTypes: { arkham: "city", sea: "sea" },
    },
    investigators: Object.fromEntries(
      ["jim_culver", "mark_harrigan"].map((id) => [
        id,
        {
          startingLocationId: "arkham",
          health: 7,
          sanity: 5,
          startingAssetIds: [],
          skills: {
            influence: 1,
            lore: 1,
            observation: 2,
            strength: 1,
            will: 1,
          },
        },
      ]),
    ),
    assets: [],
    artifacts: baseGameArtifacts,
    mythosCards: baseGameMythosCards,
    mysteryIdsByAncientOne: {},
    mysteryTargetsById: {},
    ancientOnes: {
      azathoth: { startingDoom: 15, mythosDeck: [], reckoningEffectIds: [] },
    },
    conditions: [1, 2, 3].map((n) => ({
      id: `condition_detained_0${n}`,
      kind: "detained" as const,
    })),
    clues: [1, 2, 3].map((n) => ({ id: `clue${n}`, locationId: "arkham" })),
  };
}
function fixture(reckoning = false): GameState {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, {
    phase: "mythos",
    stateVersion: 7,
    leadInvestigatorId: "host",
    activePlayerId: "host",
    ancientOneId: "azathoth",
    currentMythosCardId: reckoning ? yellow : source,
    currentMythosIconIndex: reckoning ? 1 : 3,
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
  s.privateState.deckOrderById.mythos = [];
  s.privateState.deckOrderById.assets = ["spare"];
  s.privateState.tokenPoolById = {
    clues: ["clue1", "clue2", "clue3"],
    clue_discard: [],
    "held_clues:host": [],
    "held_clues:guest": [],
    "condition:detained": [1, 2, 3].map((n) => `condition_detained_0${n}`),
  };
  if (reckoning) s.ongoingMythosCardIds = [source];
  s.turnNumber=1;s.privateState.silverKey={schemaVersion:1,round:1};
  s.players[0]!.artifactIds=["artifact_the_silver_key"];
  s.privateState.deckOrderById.artifacts=baseGameArtifacts.filter(c=>c.id!=="artifact_the_silver_key").map(c=>c.id);
  return s;
}
function ctx(dice = [5, 5, 5, 5]) {
  let n = 0;
  return {
    ...createDeterministicEngineContext({
      dice,
      tokenIndexes: [0, 0, 0],
      shuffleIndexes: [0, 0, 0],
    }),
    createId: () => `id${++n}`,
  };
}
function ok(r: CommandResult) {
  expect(r.ok, !r.ok ? r.error.message : "").toBe(true);
  if (!r.ok) throw Error(r.error.message);
  return r.state;
}
function run(s: GameState, c = content(), random = ctx()) {
  return ok(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, random));
}
function choose(
  s: GameState,
  selections: string[],
  c = content(),
  random = ctx(),
  actor = s.pendingDecision!.playerId,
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
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
describe("Silver Key Patrolling",()=>{
  it("offers zero-Clue discount and resolves original retained source once after JSON",()=>{
    const s=fixture(true);s.players[1]!.locationId="sea";
    const rolled=run(s,content(),ctx([1,1]));
    expect(rolled.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    const done=choose(json(rolled),["silver-key-discount:0"],content(),ctx([6]));
    const result=ok(done);
    expect(done.ok && done.events.filter(e=>e.type==="ARTIFACT_CLUE_DISCOUNT_USED")).toHaveLength(1);
    expect(result.players[0]!.delayed).toBeFalsy();expect(result.players[0]!.conditionIds).toEqual([]);
    expect(result.privateState.tokenPoolById.clue_discard).toEqual([]);
    expect(result.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(result.ongoingMythosCardIds).toEqual([]);expect(result.mythosDiscardIds).toEqual([source]);
    expect(result.currentMythosCardId).toBe(yellow);expect(result.currentMythosIconIndex).toBe(2);
    expect(result.privateState.silverKeyPatrolling).toBeUndefined();
  });
  it("retains spent usage through Mark choices, remaining City seat and source discard",()=>{
    const s=fixture(true);s.players[0]!.investigatorId="mark_harrigan";
    const rolled=run(s,content(),ctx([1,1]));
    const delay=ok(choose(json(rolled),["silver-key-discount:0"],content(),ctx([1])));
    expect(delay.privateState.patrolling!.stage).toBe("delay");
    const detained=ok(choose(json(delay),["refuse"]));
    expect(detained.privateState.patrolling!.stage).toBe("detained");
    const done=ok(choose(json(detained),["accept"],content(),ctx([1,1])));
    expect(done.players.map(p=>p.delayed)).toEqual([undefined,true]);
    expect(done.players.map(p=>p.conditionIds)).toEqual([["condition_detained_01"],["condition_detained_02"]]);
    expect(done.privateState.silverKey!.discountUsedRound).toBe(1);expect(done.mythosDiscardIds).toEqual([source]);
  });
  it("rejects source/test/stage/trigger/seat/usage tampering including decline before RNG",()=>{
    const s=fixture(true);s.players[0]!.investigatorId="mark_harrigan";
    let rolled=run(s,content(),ctx([1,1]));
    for(const stage of ["test","delay","detained"]){
      if(stage==="delay")rolled=ok(choose(rolled,["silver-key-discount:0"],content(),ctx([1])));
      if(stage==="detained")rolled=ok(choose(rolled,["refuse"]));
      for(const mutate of [
        (s:GameState)=>{delete s.privateState.silverKeyPatrolling;},
        (s:GameState)=>{delete s.privateState.silverKeyPatrolling;delete s.privateState.patrolling;delete s.activeTest;},
        (s:GameState)=>{s.privateState.silverKey!.discountUsedRound=stage==="test"?1:undefined;},
        (s:GameState)=>{s.players[0]!.artifactIds=[];s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");},
        (s:GameState)=>{s.currentMythosCardId="mythos_yellow_02";},
        (s:GameState)=>{s.privateState.patrolling!.seats.reverse();},
        (s:GameState)=>{s.pendingDecision!.optionLabels={};},
        (s:GameState)=>{s.privateState.tokenPoolById.clues!.reverse();},
      ]){
        const bad=json(rolled);mutate(bad);const before=json(bad),rng=ctx([4]);
        expect(choose(bad,stage==="test"?[]:["refuse"],content(),rng).ok).toBe(false);
        expect(bad).toEqual(before);expect(rng.rollDie()).toBe(4);
      }
    }
  });
  it("keeps paid/decline choices, owner projection and consumed shared ledger",()=>{
    const s=fixture(true);s.players[0]!.clues=1;
    s.privateState.tokenPoolById["held_clues:host"]=[s.privateState.tokenPoolById.clues!.shift()!];
    const rolled=run(s,content(),ctx([1,1]));
    expect(rolled.pendingDecision!.optionIds).toContain("die-0");
    expect(choose(rolled,[],content(),ctx(),"guest").ok).toBe(false);
    expect(JSON.stringify(projectPublicState(rolled))).not.toMatch(/silverKeyPatrolling|silver-key-discount|held_clues/);
    const paid=ok(choose(rolled,["die-0"],content(),ctx([1])));
    expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);
    expect(paid.privateState.silverKey!.discountUsedRound).toBeUndefined();
    const declined=ok(choose(paid,[],content(),ctx([6,6])));
    expect(declined.players[0]!.delayed).toBe(true);expect(declined.privateState.silverKey!.discountUsedRound).toBeUndefined();
    const spent=fixture(true);spent.privateState.silverKey!.discountUsedRound=1;
    expect(run(spent,content(),ctx([1,1,1,1])).pendingDecision).toBeUndefined();
  });
  it("binds absence and rejects invalid source/original multi-die Trish before RNG",()=>{
    const s=fixture(true);s.players[0]!.artifactIds=[];s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
    s.players[0]!.clues=1;s.privateState.tokenPoolById["held_clues:host"]=[s.privateState.tokenPoolById.clues!.shift()!];
    const rolled=run(s,content(),ctx([1,1])),bad=json(rolled);
    bad.players[0]!.artifactIds=["artifact_the_silver_key"];bad.privateState.deckOrderById.artifacts=bad.privateState.deckOrderById.artifacts!.filter(id=>id!=="artifact_the_silver_key");
    expect(choose(bad,[]).ok).toBe(false);
    for(const mode of ["duplicate","definition","trish"]){
      const s=fixture(true),c=content();
      if(mode==="duplicate")s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
      if(mode==="definition"){c.artifacts=structuredClone(baseGameArtifacts);c.artifacts.find(x=>x.id==="artifact_the_silver_key")!.traits=["item"];}
      if(mode==="trish")s.players[1]!.investigatorId="trish_scarborough";
      const rng=ctx([4]);expect(executeCommand(s,"host",{type:"ADVANCE_MYTHOS"},c,rng).ok).toBe(false);expect(rng.rollDie()).toBe(4);
    }
    const one=fixture(true),c=content();c.investigators.jim_culver!.skills.observation=1;one.players[1]!.investigatorId="trish_scarborough";
    expect(run(one,c,ctx([1])).pendingDecision!.optionIds).toContain("silver-key-discount:0");
  });
  it("binds entry choices and retains activation semantics",()=>{
    const initial=run(fixture());expect(initial.privateState.silverKeyPatrolling).toBeDefined();
    const bad=json(initial);delete bad.privateState.silverKeyPatrolling;expect(choose(bad,["host"]).ok).toBe(false);
    const done=ok(choose(json(initial),["guest"]));expect(done.ongoingMythosCardIds).toEqual([source]);expect(done.privateState.silverKeyPatrolling).toBeUndefined();
  });
  it("retains spent discount when late Detained draw fails, then retries once",()=>{
    const s=fixture(true);s.players[0]!.investigatorId="mark_harrigan";s.players[1]!.locationId="sea";
    const rolled=run(s,content(),ctx([1,1]));
    const delay=ok(choose(rolled,["silver-key-discount:0"],content(),ctx([1])));
    const detained=ok(choose(delay,["accept"]));expect(detained.players[0]!.delayed).toBe(true);
    const before=json(detained),rng=createDeterministicEngineContext({tokenIndexes:[99]});
    expect(choose(detained,["accept"],content(),rng).ok).toBe(false);expect(detained).toEqual(before);
    const done=ok(choose(json(detained),["accept"]));expect(done.players[0]!.conditionIds).toEqual(["condition_detained_01"]);
    expect(done.privateState.silverKey!.discountUsedRound).toBe(1);expect(done.mythosDiscardIds).toEqual([source]);
  });
  it("honors Blessed/Cursed thresholds and permits pre-Patrolling Reckoning order",()=>{
    for(const threshold of [4,6]){
      const s=fixture(true),c=content(),id=threshold===4?"condition_blessed_01":"condition_cursed_01";
      c.conditions!.push({id,kind:threshold===4?"blessed":"cursed"});s.players[0]!.conditionIds=[id];s.players[1]!.locationId="sea";
      const rolled=run(s,c,ctx([1,1]));expect(rolled.activeTest!.successThreshold).toBe(threshold);
      // The next die resolves the Condition's own Reckoning; 3 retains either card.
      const done=ok(choose(json(rolled),["silver-key-discount:0"],c,ctx([threshold,3,3,3,3])));
      expect(done.players[0]!.conditionIds).toEqual([id]);expect(done.players[0]!.delayed).toBeFalsy();
    }
    const s=fixture(true);s.ongoingMythosCardIds!.push("mythos_green_10");
    const order=run(s);expect(order.pendingDecision!.continuation).toBe("mythos_reckoning_order");
    expect(order.privateState.silverKeyPatrolling).toBeUndefined();
    expect(ok(choose(json(order),[source],content(),ctx([1,1]))).pendingDecision!.optionIds).toContain("silver-key-discount:0");
  });

});
