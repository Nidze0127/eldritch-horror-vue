import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { createLobby, createDeterministicEngineContext, executeCommand, resolveLocationEncounter, projectPublicState, type CommandResult, type GameContent, type GameState } from "../src/index.js";

const statue = "artifact_grotesque_statue", key = "artifact_the_silver_key", discounted = `${statue}:silver-key`;
function fixture(clues = 0) {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, { phase: "mythos", turnNumber: 1, ancientOneId: "azathoth", doom: 8, activePlayerId: "host", leadInvestigatorId: "host", currentMythosCardId: "mythos_yellow_17", currentMythosIconIndex: 0 });
  s.players.forEach((p, i) => Object.assign(p, { investigatorId: "jim_culver", locationId: "arkham", health: 5, sanity: 5, clues: i ? 0 : clues, artifactIds: i ? [] : [statue, key], assetIds: [], conditionIds: i ? [] : ["condition_paranoia_01"] }));
  s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  s.privateState.deckOrderById.artifacts = [];
  s.privateState.tokenPoolById = { clues: clues ? [] : ["clue"], clue_discard: [], "held_clues:host": clues ? ["clue"] : [], "held_clues:guest": [] };
  const c: GameContent = { artifacts: baseGameArtifacts.filter(a => [statue, key].includes(a.id)), clues: [{ id: "clue", locationId: "arkham" }], assets: [],
    investigators: { jim_culver: { startingLocationId: "arkham", health: 5, sanity: 5, startingAssetIds: [], startingClues: 0, skills: { lore: 2, influence: 2, observation: 2, strength: 2, will: 2 } } },
    conditions: [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }], mythosCards: [{ id: "mythos_yellow_17", color: "yellow", icons: [], effect: { type: "each_investigator_from_bad_to_worse" } }],
    mysteryIdsByAncientOne: {}, mysteryTargetsById: {}, map: { routes: [], adjacentLocationIds: {}, locationTypes: { arkham: "city" } } };
  return { s, c };
}
const rng = () => ({ ...createDeterministicEngineContext({ ids: ["decision", "next", "test"], dice: [1,1,6,6] }), shuffle: (items: readonly string[]) => [...items] });
function ok(r: CommandResult) { if (!r.ok) throw Error(r.error.code + ":" + r.error.message); return r.state; }
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const start = (s: GameState, c: GameContent) => ok(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, rng()));
const choose = (s: GameState, c: GameContent, selected: string, owner = "host") => executeCommand(s, owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [selected] }, c, rng());

describe("Silver Key Statue payment before acquisition admission", () => {
  it("offers zero-Clue prevention and consumes both round uses once after JSON", () => {
    const { s, c } = fixture(), original = json(s), pending = start(s, c);
    expect(s).toEqual(original);
    expect(pending.pendingDecision?.optionIds).toEqual([discounted, "skip"]);
    expect(pending.pendingDecision?.optionLabels?.[discounted]).toContain("0 Clues");
    const restored = json(pending), before = json(restored), r = choose(restored, c, discounted), done = ok(r);
    expect(restored).toEqual(before);
    expect(done.players[0]).toMatchObject({ sanity: 5, clues: 0, artifactIds: [statue, key] });
    expect(done.privateState.silverKey?.discountUsedRound).toBe(1);
    expect(done.privateState.usedStatueIds).toEqual([statue]);
    expect(done.privateState.tokenPoolById.clues).toEqual(["clue"]);
    expect(done.privateState.tokenPoolById.clue_discard).toEqual([]);
    if (!r.ok) throw Error("success required");
    expect(r.events.filter(e => e.type === "ARTIFACT_CLUE_DISCOUNT_USED")).toEqual([{ type: "ARTIFACT_CLUE_DISCOUNT_USED", playerId: "host", artifactId: key, nominalClues: 1, cluesSpent: 0 }]);
    expect(r.events.some(e => e.type === "CLUES_DISCARDED")).toBe(false);
    expect(JSON.stringify(projectPublicState(pending))).not.toMatch(/paymentBinding|silverKey|held_clues|offered/);
    expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [discounted] }, c, rng()).ok).toBe(false);
  });
  it.each([statue, "skip"])("retains explicit paid and decline alternative %s", selection => {
    const { s, c } = fixture(1), pending = start(s, c);
    expect(pending.pendingDecision?.optionIds).toEqual([statue, discounted, "skip"]);
    const done = ok(choose(json(pending), c, selection));
    expect(done.players[0]).toMatchObject({ clues: selection === statue ? 0 : 1, sanity: selection === statue ? 5 : 4 });
    expect(done.privateState.silverKey?.discountUsedRound).toBeUndefined();
    expect(done.privateState.usedStatueIds ?? []).toEqual(selection === statue ? [statue] : []);
    expect(done.privateState.tokenPoolById.clue_discard).toEqual(selection === statue ? ["clue"] : []);
  });
  it("used Key still allows paid Statue; used Statue allows neither", () => {
    const { s, c } = fixture(1); s.privateState.silverKey!.discountUsedRound = 1;
    const pending = start(s, c); expect(pending.pendingDecision?.optionIds).toEqual([statue, "skip"]);
    expect(ok(choose(json(pending), c, statue)).privateState.silverKey?.discountUsedRound).toBe(1);
    const f = fixture(); f.s.privateState.usedStatueIds = [statue];
    const done = start(f.s, f.c); expect(done.pendingDecision).toBeUndefined(); expect(done.players[0]!.sanity).toBe(4);
  });
  it("rejects the colleague and preserves the owner's choice", () => {
    const { s, c } = fixture(), pending = start(s, c), before = json(pending);
    expect(choose(pending, c, discounted, "guest")).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
    expect(pending).toEqual(before);
  });
  const mutations: [string, (s: GameState, c: GameContent) => void][] = [
    ["Key usage", s => { s.privateState.silverKey!.discountUsedRound = 1; }],
    ["missing usage", s => { delete s.privateState.silverKey; }],
    ["round", s => { s.turnNumber++; }],
    ["Key transfer", s => { s.players[0]!.artifactIds = [statue]; s.privateState.deckOrderById.artifacts = [key]; }],
    ["duplicate Key", s => { s.privateState.deckOrderById.artifacts!.push(key); }],
    ["definition", (_s, c) => { c.artifacts = c.artifacts!.map(a => a.id === key ? { ...a, engineEffects: [] } : a); }],
    ["physical Clue", s => { s.privateState.tokenPoolById.clue_discard = ["clue"]; }],
    ["loss", s => { s.privateState.fromBadToWorseLoss!.sanityLoss = 2; }],
    ["options", s => { s.pendingDecision!.optionIds = [discounted, "skip", "forged"]; }],
    ["missing binding", s => { delete (s.privateState.fromBadToWorseLoss!.offered as unknown as Record<string, unknown>).paymentBinding; }],
  ];
  it.each(mutations)("rejects restored %s even on decline without effects/RNG", (_name, mutate) => {
    const { s, c } = fixture(), pending = json(start(s, c));
    expect(pending.pendingDecision?.optionIds).toContain(discounted);
    mutate(pending, c); const before = json(pending); let calls = 0;
    const r = executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["skip"] }, c,
      { ...rng(), rollDie: () => { calls++; return 6; }, shuffle: items => { calls++; return [...items]; } });
    expect(r.ok).toBe(false); expect(calls).toBe(0); expect(pending).toEqual(before);
  });
  it("prevents board Horror before the single Strength continuation at zero Clues", () => {
    const { s, c } = fixture(); s.phase = "encounter"; s.players[0]!.sanity = 1;
    c.monsters = [{ id: "monster_test", type: "normal", horrorCheck: { modifier: 0, damage: 9 }, damageCheck: { modifier: 0, damage: 1 }, toughness: { base: 1, perInvestigator: 0 } }];
    s.monsters = [{ id: "m1", monsterId: "monster_test", locationId: "arkham", damage: 0 }]; s.monsterLocationIds = ["arkham"]; s.privateState.tokenPoolById.monsters = [];
    let rolls = 0; const context = { ...rng(), rollDie: () => { rolls++; return rolls <= 2 ? 1 : 6; } };
    const pending = ok(executeCommand(s, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "m1" }, c, context));
    expect(rolls).toBe(2); expect(pending.pendingDecision?.optionIds).toEqual([discounted, "skip"]);
    const done = ok(executeCommand(json(pending), "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [discounted] }, c, context));
    expect(rolls).toBe(4); expect(done.players[0]!.sanity).toBe(1); expect(done.monsters).toEqual([]);
    expect(done.privateState.boardCombat).toBeUndefined(); expect(done.privateState.silverKey?.discountUsedRound).toBe(1);
  });
  it("binds Key absence in the deck for an ordinary paid Statue offer", () => {
    const { s, c } = fixture(1); s.players[0]!.artifactIds = [statue]; s.privateState.deckOrderById.artifacts = [key];
    const pending = start(s, c); expect(pending.pendingDecision?.optionIds).toEqual([statue, "skip"]);
    expect(ok(choose(json(pending), c, statue)).privateState.silverKey?.discountUsedRound).toBeUndefined();
    pending.players[0]!.artifactIds!.push(key); pending.privateState.deckOrderById.artifacts = [];
    const before = json(pending); expect(choose(pending, c, "skip").ok).toBe(false); expect(pending).toEqual(before);
  });
  it("does not offer exhausted zero-Clue payment or a colleague's Key", () => {
    const f = fixture(); f.s.privateState.silverKey!.discountUsedRound = 1;
    const done = start(f.s, f.c); expect(done.pendingDecision).toBeUndefined(); expect(done.players[0]!.sanity).toBe(4);
    const { s, c } = fixture(); s.players[0]!.artifactIds = [statue]; s.players[1]!.artifactIds = [key];
    expect(start(s, c).players[0]!.sanity).toBe(4);
  });
  it("retains simultaneous Health loss with discounted prevention and advances once", () => {
    const { s, c } = fixture(); c.conditions!.push({ id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" });
    s.players[0]!.conditionIds!.push("condition_leg_injury_01");
    const done = ok(choose(json(start(s, c)), c, discounted));
    expect(done.players[0]).toMatchObject({ sanity: 5, health: 4 }); expect(done.pendingDecision).toBeUndefined();
  });
  it("rolls back both uses when subsequent board Strength RNG fails", () => {
    const { s, c } = fixture(); s.phase = "encounter";
    c.monsters = [{ id: "monster_test", type: "normal", horrorCheck: { modifier: 0, damage: 2 }, damageCheck: { modifier: 0, damage: 1 }, toughness: { base: 1, perInvestigator: 0 } }];
    s.monsters = [{ id: "m1", monsterId: "monster_test", locationId: "arkham", damage: 0 }]; s.monsterLocationIds = ["arkham"]; s.privateState.tokenPoolById.monsters = [];
    const pending = ok(executeCommand(s, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "m1" }, c, rng())), before = json(pending);
    expect(() => executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [discounted] }, c,
      { ...rng(), rollDie: () => { throw Error("invalid Strength RNG"); } })).toThrow("invalid Strength RNG");
    expect(pending).toEqual(before);
    expect(pending.privateState.silverKey?.discountUsedRound).toBeUndefined(); expect(pending.privateState.usedStatueIds).toBeUndefined();
  });
  it("fails closed for initial missing usage before ordinary loss", () => {
    const { s, c } = fixture(); delete s.privateState.silverKey; const before = json(s);
    expect(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, rng()).ok).toBe(false); expect(s).toEqual(before);
  });
  it("keeps the independently unsupported Lightning action with held Key closed", () => {
    const { s, c } = fixture(); s.phase = "action"; s.actionsRemaining = 2;
    const gun = "artifact_lightning_gun";
    c.artifacts = [...c.artifacts!, baseGameArtifacts.find(a => a.id === gun)!]; s.players[0]!.artifactIds!.push(gun);
    c.monsters = [{ id: "monster_test", type: "normal", count: 1, horrorCheck: null, damageCheck: { modifier: 0, damage: 1 }, toughness: { base: 1, perInvestigator: 0 } }];
    s.monsters = [{ id: "m1", monsterId: "monster_test", locationId: "arkham", damage: 0 }]; s.monsterLocationIds = ["arkham"]; s.privateState.tokenPoolById.monsters = [];
    const before = json(s);
    expect(executeCommand(s, "host", { type: "USE_ARTIFACT_ACTION", artifactId: gun }, c, rng()).ok).toBe(false); expect(s).toEqual(before);
  });
  it("keeps nested Clue costs closed before prefix effects or test RNG", () => {
    const { s, c } = fixture(); s.phase = "encounter";
    c.locationEncounters = [{ id: "encounter_general_01", deck: "general", sections: { city: { kind: "sequence", steps: [
      { kind: "optional", cost: [{ kind: "clues", amount: -1 }], reward: { kind: "effects", effects: [] } },
      { kind: "test", skill: "will", modifier: 0, pass: { kind: "effects", effects: [] }, fail: { kind: "effects", effects: [] } },
    ] } } }];
    s.privateState.deckOrderById["encounter:general"] = ["encounter_general_01"];
    const before = json(s); let calls = 0;
    expect(resolveLocationEncounter(s, "host", "general", c, { ...rng(), rollDie: () => { calls++; return 6; } }).ok).toBe(false);
    expect(s).toEqual(before); expect(calls).toBe(0);
  });
});
