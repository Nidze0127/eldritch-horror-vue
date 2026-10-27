import { describe, expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { createLobby, createDeterministicEngineContext, gainNamedArtifact, resolveLocationEncounter, projectStateForPlayer, type EngineContext, executeCommand, type GameState, type CommandResult, type GameContent } from "../src/index.js";

const statue = "artifact_grotesque_statue";
function fixture() {
  const clues = Array.from({ length: 6 }, (_, i) => ({ id: `clue_${i}`, locationId: "arkham" }));
  const content: GameContent = { artifacts: baseGameArtifacts, clues, assets: [], investigators: {},
    mysteryIdsByAncientOne: {}, mysteryTargetsById: {}, map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city" } } };
  const state = createLobby(["host", "guest"]);
  state.turnNumber = 1; state.privateState.silverKey = { schemaVersion: 1, round: 1 };
  state.phase = "encounter"; state.activePlayerId = "host"; state.ancientOneId = "azathoth"; state.doom = 12;
  Object.assign(state.players[0]!, { health: 5, sanity: 7, clues: 0, locationId: "arkham", artifactIds: [] });
  state.privateState.deckOrderById.artifacts = baseGameArtifacts.map(card => card.id);
  state.privateState.tokenPoolById = { clues: clues.map(card => card.id), clue_discard: [], "held_clues:host": [], "held_clues:guest": [] };
  return { state, content };
}
const context = () => ({ ...createDeterministicEngineContext({ tokenIndexes: [0, 0, 0, 0, 0], ids: ["d1", "d2", "d3", "d4"] }), shuffle: (items: readonly string[]) => [...items] });

describe("Grotesque Statue printed deck gain", () => {
  it("gains the physical Artifact and five physical Clues without mutating its input", () => {
    const { state, content } = fixture(), before = structuredClone(state);
    const result = gainNamedArtifact(state, "host", statue, content, context());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.players[0]?.artifactIds).toEqual([statue]);
    expect(result.state.players[0]?.clues).toBe(5);
    expect(result.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(5);
    expect(result.state.privateState.tokenPoolById.clues).toHaveLength(1);
    expect(result.events).toContainEqual({ type: "CLUE_GAINED", playerId: "host", amount: 5 });
    expect(state).toEqual(before);
  });
  it("unavailable named search gives no Artifact or on-gain Clues", () => {
    const { state, content } = fixture();
    state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
    state.players[1]!.artifactIds = [statue];
    const result = gainNamedArtifact(state, "host", statue, content, context());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.players[0]?.clues).toBe(0);
    expect(result.state.players[0]?.artifactIds).toEqual([]);
    expect(result.events).toEqual([]);
  });
  it("exhausted supply grants the two remaining physical Clues", () => {
    const { state, content } = fixture();
    content.clues = content.clues!.slice(0, 2);
    state.privateState.tokenPoolById.clues = content.clues.map(card => card.id);
    const result = gainNamedArtifact(state, "host", statue, content, context());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.players[0]?.clues).toBe(2);
    expect(result.state.privateState.tokenPoolById["held_clues:host"]).toEqual(content.clues.map(card => card.id));
  });
  it("rejects an inconsistent holding atomically before acquiring Statue", () => {
    const { state, content } = fixture(); state.players[0]!.clues = 1;
    const before = structuredClone(state);
    expect(gainNamedArtifact(state, "host", statue, content, context())).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
    expect(state).toEqual(before);
  });
  it("rejects duplicate physical Clues before search shuffle or Clue draw", () => {
    const { state, content } = fixture();
    state.privateState.tokenPoolById.clue_discard = [state.privateState.tokenPoolById.clues![0]!];
    const before = structuredClone(state);
    let calls = 0;
    const rng = { ...context(), shuffle: (items: readonly string[]) => { calls++; return [...items]; }, drawToken: (items: readonly string[]) => { calls++; return { token: items[0]!, remaining: items.slice(1) }; } };
    expect(gainNamedArtifact(state, "host", statue, content, rng)).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
    expect(calls).toBe(0);
    expect(state).toEqual(before);
  });
});

const box = "asset_puzzle_box";
function boxFixture() {
  const { state, content } = fixture();
  state.phase = "action"; state.actionsRemaining = 2;
  content.assets = baseGameAssets;
  content.investigators = { akachi_onyele: { startingLocationId: "arkham", health: 5, sanity: 7, startingAssetIds: [], startingClues: 0, skills: { lore: 2, influence: 2, observation: 2, strength: 2, will: 2 } } };
  Object.assign(state.players[0]!, { investigatorId: "akachi_onyele", assetIds: [box], maxHealth: 5, maxSanity: 7 });
  return { state, content };
}
function unwrap(result: CommandResult): GameState {
  if (!result.ok) throw new Error(result.error.code + ": " + result.error.message);
  return result.state;
}
function boxChoice(state: GameState, content: GameContent, selected: string, dice: number[] = []) {
  return executeCommand(state, "host", { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: [selected] }, content, createDeterministicEngineContext({ dice, ids: ["test", "choice", "more"], tokenIndexes: [0,0,0,0,0] }));
}
describe("Statue Puzzle Box deck gain", () => {
  it("pure offer neither draws Clues nor consumes RNG; successful draw gains five", () => {
    const { state, content } = boxFixture();
    let rng = 0;
    const offered = unwrap(executeCommand(state, "host", { type: "REST" }, content, { ...context(), shuffle: items => { rng++; return [...items]; }, drawToken: items => { rng++; return { token: items[0]!, remaining: items.slice(1) }; } }));
    expect(rng).toBe(0); expect(offered.players[0]!.clues).toBe(0);
    const done = unwrap(boxChoice(offered, content, `${box}:attempt`, [6]));
    expect(done.players[0]).toMatchObject({ clues: 5, artifactIds: [statue], assetIds: [] });
    expect(done.assetDiscardIds).toEqual([box]); expect(done.actionsRemaining).toBe(1);
    expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(5);
  });
  it.each(["failed", "declined"])("%s test gains nothing", mode => {
    const { state, content } = boxFixture();
    const offered = unwrap(executeCommand(state, "host", { type: "REST" }, content, context()));
    const done = unwrap(boxChoice(offered, content, `${box}:${mode === "declined" ? "skip" : "attempt"}`, [1]));
    expect(done.players[0]).toMatchObject({ clues: 0, artifactIds: [], assetIds: [box] });
    expect(done.privateState.deckOrderById.artifacts).toEqual(state.privateState.deckOrderById.artifacts);
  });
  it("rejects corrupted restored supply before dice, Box discard or Rest advancement", () => {
    const { state, content } = boxFixture();
    const offered = unwrap(executeCommand(state, "host", { type: "REST" }, content, context()));
    offered.privateState.tokenPoolById.clue_discard = ["clue_0"];
    const before = structuredClone(offered);
    const result = boxChoice(offered, content, `${box}:attempt`);
    expect(result).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
    expect(offered).toEqual(before);
  });
  it("recycles physical discard with injected order only on actual gain", () => {
    const { state, content } = fixture();
    state.privateState.tokenPoolById.clues = [];
    state.privateState.tokenPoolById.clue_discard = content.clues!.map(card => card.id);
    let shuffles = 0;
    const done = unwrap(gainNamedArtifact(state, "host", statue, content, { ...context(), shuffle: items => { shuffles++; return [...items].reverse(); } }));
    expect(shuffles).toBe(2);
    expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue_5","clue_4","clue_3","clue_2","clue_1"]);
    expect(done.privateState.tokenPoolById.clue_discard).toEqual([]);
  });
});

function lossFixture() {
  const { state, content } = boxFixture();
  state.players[0]!.assetIds = [];
  state.players[1]!.investigatorId = "akachi_onyele";
  state.phase = "mythos"; state.currentMythosCardId = "mythos_yellow_17"; state.currentMythosIconIndex = 0;
  state.leadInvestigatorId = "host";
  Object.assign(state.players[1]!, { health: 5, sanity: 7, locationId: "arkham" });
  content.mythosCards = [{ id: "mythos_yellow_17", color: "yellow", icons: [], effect: { type: "each_investigator_from_bad_to_worse" } }];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  Object.assign(state.players[0]!, { artifactIds: [statue], clues: 1, conditionIds: ["condition_paranoia_01"] });
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  state.privateState.tokenPoolById.clues!.shift(); state.privateState.tokenPoolById["held_clues:host"] = ["clue_0"];
  return { state, content };
}
function lossStart(state: GameState, content: GameContent) {
  return executeCommand(state, "host", { type: "ADVANCE_MYTHOS" }, content, context());
}
describe("Statue ordinary loss", () => {
  it.each([statue, "skip"])("self-only no-Asset offer resumes %s once after JSON", selection => {
    const { state, content } = lossFixture();
    const offered = unwrap(lossStart(state, content));
    expect(offered.pendingDecision).toMatchObject({ playerId: "host", visibility: "owner" });
    expect(offered.pendingDecision!.optionIds).toEqual([statue, "skip"]);
    expect(offered.players[0]!.sanity).toBe(7);
    expect(executeCommand(offered, "guest", { type: "RESOLVE_DECISION", decisionId: offered.pendingDecision!.id, selectedOptionIds: [selection] }, content, context())).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
    const done = unwrap(boxChoice(JSON.parse(JSON.stringify(offered)) as GameState, content, selection));
    expect(done.players[0]).toMatchObject({ sanity: selection === statue ? 7 : 6, clues: selection === statue ? 0 : 1, artifactIds: [statue] });
    expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(selection === statue ? ["clue_0"] : []);
    expect(done.usedArtifactActionIds ?? []).toEqual([]);
    expect(boxChoice({ ...done, pendingDecision: offered.pendingDecision }, content, selection).ok).toBe(false);
  });
  it.each(["source", "descriptor", "duplicate-artifact", "duplicate-clue", "numeric", "missing-pool"])("rejects restored %s even on decline", mode => {
    const { state, content } = lossFixture();
    const offered = unwrap(lossStart(state, content));
    expect(offered.pendingDecision).toBeDefined();
    if (mode === "source") offered.players[0]!.artifactIds = [];
    if (mode === "descriptor") content.artifacts = content.artifacts!.map(card => card.id === statue ? { id: statue, engineEffects: [] } : card);
    if (mode === "duplicate-artifact") offered.privateState.deckOrderById.artifacts!.push(statue);
    if (mode === "duplicate-clue") offered.privateState.tokenPoolById.clue_discard = ["clue_0"];
    if (mode === "numeric") offered.players[0]!.clues = 2;
    if (mode === "missing-pool") delete offered.privateState.tokenPoolById.clues;
    const before = structuredClone(offered);
    expect(boxChoice(offered, content, "skip").ok).toBe(false);
    expect(offered).toEqual(before);
  });
  it("colleague Whiskey is offered first; after decline self Statue pays", () => {
    const { state, content } = lossFixture(); content.assets = baseGameAssets;
    state.players[1]!.assetIds = ["asset_whiskey"];
    const colleague = unwrap(lossStart(state, content));
    expect(colleague.pendingDecision?.playerId).toBe("guest");
    const self = unwrap(executeCommand(colleague, "guest", { type: "RESOLVE_DECISION", decisionId: colleague.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, context()));
    expect(self.pendingDecision?.playerId).toBe("host");
    const done = unwrap(boxChoice(self, content, statue));
    expect(done.players[1]!.assetIds).toEqual(["asset_whiskey"]); expect(done.players[0]!.sanity).toBe(7);
  });
  it("colleague Statue cannot prevent the recipient loss", () => {
    const { state, content } = lossFixture(); state.players[0]!.artifactIds = []; state.players[1]!.artifactIds = [statue];
    const done = unwrap(lossStart(state, content)); expect(done.pendingDecision).toBeUndefined(); expect(done.players[0]!.sanity).toBe(6);
  });
});

describe("Statue live checkpoints and exclusions", () => {
  it.each(["duplicate-clue", "descriptor"])("rejects initially invalid %s before loss", mode => {
    const { state, content } = lossFixture();
    if (mode === "duplicate-clue") state.privateState.tokenPoolById.clue_discard = ["clue_0"];
    else content.artifacts = content.artifacts!.map(card => card.id === statue ? { id: statue, engineEffects: [] } : card);
    const before = structuredClone(state); expect(lossStart(state, content).ok).toBe(false); expect(state).toEqual(before);
  });
  it("ordinary encounter offers without Assets, prevents all uncapped Sanity and only once per round", () => {
    const { state, content } = lossFixture(); state.phase = "encounter";
    state.players[0]!.clues = 2; state.privateState.tokenPoolById.clues!.shift(); state.privateState.tokenPoolById["held_clues:host"]!.push("clue_1");
    state.privateState.deckOrderById["encounter:general"] = ["encounter_general_01", "encounter_general_02"];
    content.locationEncounters = [{ id: "encounter_general_01", deck: "general", sections: { city: { kind: "sequence", steps: [
      { kind: "effects", effects: [{ kind: "health", amount: -1 }, { kind: "sanity", amount: -9 }] },
      { kind: "effects", effects: [{ kind: "sanity", amount: -1 }] } ] } } }];
    const offered = unwrap(resolveLocationEncounter(state, "host", "general", content, context()));
    expect(offered.pendingDecision?.optionIds).toEqual([statue,"skip"]);
    expect(projectStateForPlayer(offered, "guest").pendingDecision).not.toHaveProperty("optionIds");
    const done = unwrap(boxChoice(JSON.parse(JSON.stringify(offered)) as GameState, content, statue));
    expect(done.players[0]).toMatchObject({ health: 4, sanity: 6, clues: 1, artifactIds: [statue] });
    expect(done.privateState.usedStatueIds).toEqual([statue]);
    expect(done.locationDiscardIdsByDeck?.general).toEqual(["encounter_general_01"]);
  });
  it("combat Horror pauses before Strength and prevents uncapped lethal loss", () => {
    const { state, content } = lossFixture(); state.phase = "encounter"; state.players[0]!.sanity = 1;
    content.monsters = [{ id: "monster_test", type: "normal", horrorCheck: {modifier:0,damage:9}, damageCheck: {modifier:0,damage:2}, toughness: {base:1,perInvestigator:0} }];
    state.monsters = [{ id: "m1", monsterId: "monster_test", locationId: "arkham", damage: 0 }]; state.monsterLocationIds = ["arkham"]; state.privateState.tokenPoolById.monsters = [];
    let rolls = 0;
    const rng: EngineContext = { ...context(), rollDie: () => { rolls++; return rolls <= 2 ? 1 : 6; } };
    const offered = unwrap(executeCommand(state, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "m1" }, content, rng));
    expect(rolls).toBe(2); expect(offered.pendingDecision?.optionIds).toEqual([statue,"skip"]);
    const done = unwrap(executeCommand(JSON.parse(JSON.stringify(offered)) as GameState, "host", { type: "RESOLVE_DECISION", decisionId: offered.pendingDecision!.id, selectedOptionIds: [statue] }, content, rng));
    expect(rolls).toBe(4); expect(done.players[0]).toMatchObject({ sanity: 1, health: 5, clues: 0 });
    expect(done.monsters).toEqual([]); expect(done.privateState.tokenPoolById.monsters).toEqual(["monster_test"]);
  });
  it("Tide keeps simultaneous Health, prevents Sanity and advances seats once", () => {
    const { state, content } = lossFixture();
    content.mythosCards = [{ id: "mythos_yellow_17", color: "yellow", icons: [], effect: { type: "each_investigator_tide_of_despair" } }];
    const first = unwrap(lossStart(state, content));
    const offered = unwrap(boxChoice(first, content, "lose_health_and_sanity"));
    expect(offered.pendingDecision?.optionIds).toContain(statue);
    const done = unwrap(boxChoice(offered, content, statue));
    expect(done.players[0]).toMatchObject({ health: 3, sanity: 7, clues: 0 });
    expect(done.pendingDecision?.playerId).toBe("guest");
  });
  it("printed Sanity payment never prompts Statue", () => {
    const { state, content } = lossFixture(); state.phase = "action"; state.actionsRemaining = 2;
    const ruby = "artifact_ruby_of_rlyeh";
    state.players[0]!.artifactIds!.push(ruby); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== ruby);
    const done = unwrap(executeCommand(state, "host", { type: "USE_ARTIFACT_ABILITY", artifactId: ruby }, content, context()));
    expect(done.players[0]).toMatchObject({ sanity: 6, clues: 1 }); expect(done.pendingDecision).toBeUndefined(); expect(done.privateState.usedStatueIds).toBeUndefined();
  });
  it("actual round transition resets only prevention usage, retained through unrelated commands", () => {
    const { state, content } = lossFixture();
    const used = unwrap(boxChoice(unwrap(lossStart(state, content)), content, statue));
    expect(used.privateState.usedStatueIds).toEqual([statue]);
    const round = unwrap(executeCommand(used, "host", { type: "BEGIN_NEXT_ROUND" }, content, context()));
    expect(round.privateState.usedStatueIds).toEqual([]);
  });
});

describe("Statue compatibility and terminal effects", () => {
  it("retains existing serialized Asset offers without a new source discriminant", () => {
    const { state, content } = lossFixture(); state.players[1]!.assetIds = ["asset_whiskey"];
    const offered = unwrap(lossStart(state, content));
    const json = JSON.parse(JSON.stringify(offered)) as GameState;
    delete (json.privateState.fromBadToWorseLoss!.offered as { kind?: string }).kind;
    const done = unwrap(executeCommand(json, "guest", { type: "RESOLVE_DECISION", decisionId: json.pendingDecision!.id, selectedOptionIds: ["asset_whiskey"] }, content, context()));
    expect(done.players[0]!.sanity).toBe(7); expect(done.players[0]!.clues).toBe(1); expect(done.privateState.usedStatueIds).toBeUndefined();
  });
  it("Health-only ordinary loss never offers Statue", () => {
    const { state, content } = lossFixture();
    content.conditions = [{id:"condition_leg_injury_01",kind:"leg_injury",trait:"injury"}]; state.players[0]!.conditionIds = ["condition_leg_injury_01"];
    const done = unwrap(lossStart(state, content)); expect(done.pendingDecision).toBeUndefined(); expect(done.players[0]).toMatchObject({health:4,sanity:7,clues:1});
  });
  it("preventing Sanity does not prevent simultaneous lethal Health", () => {
    const { state, content } = lossFixture(); state.players[0]!.health = 1;
    content.conditions = [...content.conditions!,{id:"condition_leg_injury_01",kind:"leg_injury",trait:"injury"}]; state.players[0]!.conditionIds!.push("condition_leg_injury_01");
    const offered = unwrap(lossStart(state, content));
    expect(offered.pendingDefeat).toBeUndefined();
    const done = unwrap(boxChoice(offered, content, statue));
    expect(done.players[0]).toMatchObject({health:0,sanity:7,defeated:true}); expect(done.privateState.usedStatueIds).toEqual([statue]);
  });
  it("late Clue draw failure rolls back successful Box and action completion", () => {
    const { state, content } = boxFixture();
    const offered = unwrap(executeCommand(state, "host", {type:"REST"}, content, context()));
    const before = structuredClone(offered);
    const result = executeCommand(offered, "host", {type:"RESOLVE_DECISION",decisionId:offered.pendingDecision!.id,selectedOptionIds:[`${box}:attempt`]}, content,
      {...createDeterministicEngineContext({dice:[6],ids:["test"]}),drawToken:items=>({token:"unknown",remaining:items.slice(1)})});
    expect(result).toMatchObject({ok:false,error:{code:"CLUE_CONTENT_MISSING"}}); expect(offered).toEqual(before);
  });
});

describe("Statue caller boundaries", () => {
  it("does not prevent an accepted ordinary encounter printed Sanity cost", () => {
    const { state, content } = lossFixture(); state.phase = "encounter";
    state.privateState.deckOrderById["encounter:general"] = ["encounter_general_01","encounter_general_02"];
    content.locationEncounters = [{id:"encounter_general_01",deck:"general",sections:{city:{kind:"optional",cost:[{kind:"sanity",amount:-1}],reward:{kind:"effects",effects:[{kind:"recover_health",amount:1}]}}}}];
    const offered = unwrap(resolveLocationEncounter(state,"host","general",content,context()));
    const done = unwrap(boxChoice(offered,content,"accept"));
    expect(done.pendingDecision).toBeUndefined(); expect(done.players[0]).toMatchObject({sanity:6,clues:1}); expect(done.privateState.usedStatueIds).toBeUndefined();
  });
  it("a restored Tome source cannot be substituted with a supported Statue", () => {
    const { state, content } = lossFixture(); state.phase="action"; state.actionsRemaining=2;
    const tome="artifact_ttka_halot";
    state.players[0]!.artifactIds!.push(tome); state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==tome);
    const offered=unwrap(executeCommand(state,"host",{type:"USE_ARTIFACT_ACTION",artifactId:tome},content,{...context(),rollDie:()=>1}));
    expect(offered.activeTest).toBeDefined(); offered.activeTest!.sourceArtifactId=statue;
    const before=structuredClone(offered);
    expect(executeCommand(offered,"host",{type:"RESOLVE_DECISION",decisionId:offered.pendingDecision!.id,selectedOptionIds:[]},content,context()).ok).toBe(false);
    expect(offered).toEqual(before);
  });
});

describe("Statue physical acquisition preflight", () => {
  it("rejects an absent target holding before named-search shuffle", () => {
    const {state,content}=fixture(); delete state.privateState.tokenPoolById["held_clues:host"];
    let calls=0;
    const result=gainNamedArtifact(state,"host",statue,content,{...context(),shuffle:items=>{calls++;return [...items];}});
    expect(result).toMatchObject({ok:false,error:{code:"CLUE_CONTENT_MISSING"}}); expect(calls).toBe(0);
  });
});
