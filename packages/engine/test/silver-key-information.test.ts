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
    assets: [], artifacts: baseGameArtifacts,
    mysteryIdsByAncientOne: {},
    mysteryTargetsById: {},
    clues: [1, 2, 3, 4].map((n) => ({ id: `clue${n}`, locationId: "arkham" })),
    mythosCards: [
      {
        id: "mythos_green_01",
        color: "green",
        icons: [
          { type: "advance_omen" },
          { type: "monster_surge" },
          { type: "spawn_clues" },
        ],
        effect: { type: "lead_test_influence_gain_clues" },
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
    currentMythosCardId: "mythos_green_01",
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
  s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  s.players[0]!.artifactIds = ["artifact_the_silver_key"];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== "artifact_the_silver_key").map(c => c.id);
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
function withClue(s: GameState) {
  s.players[0]!.clues = 1;
  s.privateState.tokenPoolById["held_clues:host"] = [
    s.privateState.tokenPoolById.clues!.shift()!,
  ];
  return s;
}

describe("Silver Key Buying Information", () => {
  it("offers zero-Clue explicit discount and awards final physical result once after JSON", () => {
    const rolled = accepted(run(fixture(), content(), ctx([1, 5]))).state;
    expect(rolled.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    expect(rolled.currentMythosCardId).toBe("mythos_green_01");
    const paid = accepted(resolve(json(rolled), ["silver-key-discount:0"], content(), ctx([6])));
    expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(paid.state.players[0]!.clues).toBe(2);
    expect(paid.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
    expect(paid.state.privateState.tokenPoolById.clue_discard).toEqual([]);
    expect(paid.events.filter(e => e.type === "ARTIFACT_CLUE_DISCOUNT_USED")).toHaveLength(1);
    expect(paid.state.currentMythosCardId).toBeUndefined(); expect(paid.state.replacementWindow).toBe(true);
    expect(paid.state.privateState).not.toHaveProperty("silverKeyInformation");
    expect(executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: rolled.pendingDecision!.id, selectedOptionIds: ["silver-key-discount:0"] }, content(), ctx()).ok).toBe(false);
  });
  it("keeps paid alternatives and decline without discount consumption", () => {
    const rolled = accepted(run(withClue(fixture()), content(), ctx([1, 1]))).state;
    expect(rolled.pendingDecision!.optionIds).toContain("die-0");
    expect(rolled.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    const paid = accepted(resolve(rolled, ["die-0"], content(), ctx([1]))).state;
    expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);
    expect(paid.privateState.silverKey!.discountUsedRound).toBeUndefined();
    const done = accepted(resolve(paid, [])).state;
    expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined(); expect(done.players[0]!.clues).toBe(0);
  });
  it("honors shared spent usage and owner/public isolation", () => {
    const s=fixture(); s.privateState.silverKey!.discountUsedRound=1;
    const done=accepted(run(s,content(),ctx([1,1]))).state; expect(done.pendingDecision).toBeUndefined();
    const rolled=accepted(run(fixture(),content(),ctx([1,1]))).state;
    expect(resolve(rolled,[],content(),ctx(),"guest").ok).toBe(false);
    expect(JSON.stringify(projectPublicState(rolled))).not.toMatch(/silverKeyInformation|silver-key-discount|held_clues/);
  });
  it("rejects source/test/card/usage/options/continuation tampering even on decline before RNG", () => {
    for(const mutate of [
      (s:GameState)=>{delete (s.privateState as unknown as Record<string,unknown>).silverKeyInformation;},
      (s:GameState)=>{delete s.activeTest;},
      (s:GameState)=>{s.activeTest!.dice[0]=6;},
      (s:GameState)=>{s.activeTest!.continuation="mythos_arrests";},
      (s:GameState)=>{s.pendingDecision!.optionLabels={};},
      (s:GameState)=>{s.privateState.silverKey!.discountUsedRound=1;},
      (s:GameState)=>{s.currentMythosIconIndex=0;},
      (s:GameState)=>{s.leadInvestigatorId="guest";},
      (s:GameState)=>{s.players[0]!.artifactIds=[];s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");},
      (s:GameState)=>{s.privateState.tokenPoolById.clues!.reverse();},
    ]) {
      const rolled=accepted(run(fixture(),content(),ctx([1,1]))).state;mutate(rolled);
      const before=json(rolled),rng=ctx([4]); expect(resolve(rolled,[],content(),rng).ok).toBe(false);
      expect(rolled).toEqual(before);expect(rng.rollDie()).toBe(4);
    }
  });
  it("validates canonical source and Trish multi-die interaction initially before RNG", () => {
    for(const mode of ["duplicate","definition","trish"]){
      const s=fixture(),c=content();
      if(mode==="duplicate")s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
      if(mode==="definition") {c.artifacts=structuredClone(baseGameArtifacts);c.artifacts.find(c=>c.id==="artifact_the_silver_key")!.traits=["item"];}
      if(mode==="trish")s.players[1]!.investigatorId="trish_scarborough";
      const rng=ctx([4]);expect(run(s,c,rng).ok).toBe(false);expect(rng.rollDie()).toBe(4);
    }
    const s=fixture(),c=content();c.investigators.jim_culver!.skills.influence=1;s.players[1]!.investigatorId="trish_scarborough";
    const rolled=accepted(run(s,c,ctx([1]))).state;expect(rolled.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    expect(accepted(resolve(rolled,["silver-key-discount:0"],c,ctx([6]))).state.players[0]!.clues).toBe(1);
  });
  it("binds Key absence and content even for decline",()=>{
    const s=withClue(fixture());s.players[0]!.artifactIds=[];s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
    const rolled=accepted(run(s,content(),ctx([1,1]))).state;
    const corrupt=json(rolled);corrupt.players[0]!.artifactIds=["artifact_the_silver_key"];corrupt.privateState.deckOrderById.artifacts=corrupt.privateState.deckOrderById.artifacts!.filter(id=>id!=="artifact_the_silver_key");
    expect(resolve(corrupt,[]).ok).toBe(false);
    const c=content();c.artifacts=structuredClone(baseGameArtifacts);c.artifacts[0]!.name="changed";
    expect(resolve(rolled,[],c).ok).toBe(false);
  });
  it("preserves consumed discount when a later physical reward fails and retries exactly once",()=>{
    const rolled=accepted(run(withClue(fixture()),content(),ctx([1,1]))).state;
    const used=accepted(resolve(rolled,["silver-key-discount:0"],content(),ctx([6]))).state;
    expect(used.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(used.pendingDecision!.optionIds).not.toContain("silver-key-discount:0");
    expect(used.pendingDecision!.optionIds).toContain("die-0");
    const before=json(used);
    const invalid=createDeterministicEngineContext({tokenIndexes:[99]});
    expect(resolve(used,[],content(),invalid).ok).toBe(false);expect(used).toEqual(before);
    const done=accepted(resolve(json(used),[],content(),ctx())).state;
    expect(done.players[0]!.clues).toBe(2);expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  });
  it("retains Blessed/Cursed thresholds and multi-Clue ordinary payment without spending the discount",()=>{
    for(const threshold of [4,6]){
      const c=content(),s=withClue(fixture()); c.conditions=[{id:threshold===4?"condition_blessed_01":"condition_cursed_01",kind:threshold===4?"blessed":"cursed"}];
      s.players[0]!.conditionIds=[c.conditions[0]!.id];
      s.players[0]!.clues++;s.privateState.tokenPoolById["held_clues:host"]!.push(s.privateState.tokenPoolById.clues!.shift()!);
      const rolled=accepted(run(s,c,ctx([1,1]))).state;
      const rerolled=accepted(resolve(json(rolled),["die-0"],c,ctx([threshold]))).state;
      expect(rerolled.activeTest!.successes).toBe(1);expect(rerolled.activeTest!.successThreshold).toBe(threshold);
      expect(rerolled.players[0]!.clues).toBe(1);expect(rerolled.privateState.silverKey!.discountUsedRound).toBeUndefined();
      expect(accepted(resolve(rerolled,[],c)).state.players[0]!.clues).toBe(2);
    }
  });

});
