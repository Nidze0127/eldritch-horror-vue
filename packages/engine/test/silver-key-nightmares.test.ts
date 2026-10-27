import { describe, expect, it } from "vitest";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import { createLobby, executeCommand, projectPublicState, type CommandResult, type GameContent, type GameState } from "../src/index.js";
import { spellContext } from "./spell-fixtures.js";

const key = "artifact_the_silver_key";
function fixture(clues = 0) {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, { phase: "mythos", turnNumber: 1, ancientOneId: "azathoth", doom: 8,
    currentMythosCardId: "mythos_yellow_02", currentMythosIconIndex: 3, leadInvestigatorId: "host", activePlayerId: "host" });
  s.players.forEach((p, i) => Object.assign(p, { investigatorId: "jim_culver", locationId: "arkham", health: 5, sanity: 5,
    assetIds: [], artifactIds: i ? [] : [key], clues: i ? 0 : clues, conditionIds: [] }));
  s.privateState.deckOrderById.artifacts = [];
  s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  s.privateState.tokenPoolById = { clues: clues ? [] : ["clue"], clue_discard: [], "held_clues:host": clues ? ["clue"] : [],
    "held_clues:guest": [], "condition:paranoia": ["condition_paranoia_01", "condition_paranoia_02"] };
  const c: GameContent = { map: { routes: [], adjacentLocationIds: {}, locationTypes: { arkham: "city" } },
    investigators: { jim_culver: { startingLocationId: "arkham", health: 5, sanity: 5,
      skills: { lore: 2, influence: 2, observation: 2, strength: 2, will: 2 }, startingAssetIds: [], startingClues: 0 } },
    assets: [], artifacts: [{ id: key, traits: ["item", "magical"], engineEffects: [{ type: "clue_discount_and_other_world_reroll", clueDiscount: 1, rerollDice: 1 }] }],
    clues: [{ id: "clue", locationId: "arkham" }], conditions: ["condition_paranoia_01", "condition_paranoia_02"].map(id => ({ id, kind: "paranoia", trait: "madness" as const })),
    mythosCards: baseGameMythosCards, mysteryIdsByAncientOne: {}, mysteryTargetsById: {} };
  return { s, c };
}
function ok(result: CommandResult) { if (!result.ok) throw Error(result.error.code + ":" + result.error.message); return result.state; }
const start = (s: GameState, c: GameContent) => ok(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, spellContext));
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
function choose(s: GameState, c: GameContent, choice: string, owner = "host") {
  return executeCommand(s, owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [choice] }, c, spellContext);
}

describe("Silver Key Nightmares runtime before acquisition admission", () => {
  it("offers zero-Clue explicit payment and restores it, spending only the round discount once", () => {
    const { s, c } = fixture(), original = structuredClone(s), pending = start(s, c);
    expect(s).toEqual(original);
    expect(pending.pendingDecision?.optionIds).toEqual(["pay-silver-key", "skip"]);
    expect(pending.pendingDecision?.optionLabels?.["pay-silver-key"]).toContain("0 Clues");
    const before = json(pending), result = choose(before, c, "pay-silver-key"), done = ok(result);
    expect(before).toEqual(pending);
    expect(done.players.map(p => p.sanity)).toEqual([5, 3]);
    expect(done.players.map(p => p.conditionIds?.length)).toEqual([0, 1]);
    expect(done.privateState.tokenPoolById.clues).toEqual(["clue"]);
    expect(done.privateState.tokenPoolById.clue_discard).toEqual([]);
    expect(done.privateState.silverKey).toEqual({ schemaVersion: 1, round: 1, discountUsedRound: 1 });
    expect(done.privateState.nightmares).toBeUndefined();
    expect(done.currentMythosCardId).toBeUndefined();
    if (!result.ok) throw Error("success required");
    expect(result.events.filter(e => e.type === "ARTIFACT_CLUE_DISCOUNT_USED")).toEqual([
      { type: "ARTIFACT_CLUE_DISCOUNT_USED", playerId: "host", artifactId: key, nominalClues: 1, cluesSpent: 0 },
    ]);
    expect(result.events.some(e => e.type === "CLUES_DISCARDED")).toBe(false);
    expect(JSON.stringify(projectPublicState(pending))).not.toMatch(/paymentBinding|silverKey|held_clues|tokenPoolById/);
    expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["pay-silver-key"] }, c, spellContext).ok).toBe(false);
  });
  it.each(["skip", "pay-clue"])("preserves the discount when selecting %s", choice => {
    const { s, c } = fixture(1), pending = start(s, c);
    expect(pending.pendingDecision?.optionIds).toEqual(["pay-clue", "pay-silver-key", "skip"]);
    const done = ok(choose(json(pending), c, choice));
    expect(done.privateState.silverKey?.discountUsedRound).toBeUndefined();
    expect(done.players[0]!.sanity).toBe(choice === "skip" ? 3 : 5);
    expect(done.privateState.tokenPoolById.clue_discard).toEqual(choice === "skip" ? [] : ["clue"]);
  });
  it("keeps Norman substitution separate from the Key", () => {
    const { s, c } = fixture(); s.players[0]!.investigatorId = "norman_withers";
    c.investigators.norman_withers = c.investigators.jim_culver!;
    s.privateState.investigatorAbilityUsageVersion = 1;
    s.privateState.investigatorAbilityUsage = { schemaVersion: 1, normanClueSubstitutions: [] };
    const pending = start(s, c);
    expect(pending.pendingDecision?.optionIds).toEqual(["pay-norman", "pay-silver-key", "skip"]);
    const done = ok(choose(json(pending), c, "pay-norman"));
    expect(done.players[0]!.sanity).toBe(4);
    expect(done.privateState.silverKey?.discountUsedRound).toBeUndefined();
  });
  it("keeps ordinary payment when Key was used, and a colleague cannot use the owner's option", () => {
    const { s, c } = fixture(1); s.privateState.silverKey!.discountUsedRound = 1;
    const pending = start(s, c);
    expect(pending.pendingDecision?.optionIds).toEqual(["pay-clue", "skip"]);
    expect(ok(choose(json(pending), c, "pay-clue")).players[0]!.sanity).toBe(5);
    const f = fixture(), offered = start(f.s, f.c);
    expect(choose(offered, f.c, "pay-silver-key", "guest")).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
  });
  it("gives the discount only to its actual holder's seat", () => {
    const { s, c } = fixture(1); s.players[0]!.artifactIds = []; s.players[1]!.artifactIds = [key];
    const pending = start(s, c);
    expect(pending.pendingDecision?.optionIds).toEqual(["pay-clue", "skip"]);
    const next = ok(choose(pending, c, "pay-clue"));
    expect(next.pendingDecision?.playerId).toBe("guest");
    expect(next.pendingDecision?.optionIds).toEqual(["pay-silver-key", "skip"]);
    expect(ok(choose(json(next), c, "pay-silver-key", "guest")).players.map(p => p.sanity)).toEqual([5, 5]);
  });
  it("binds a valid Key in the deck even though no discount is offered", () => {
    const { s, c } = fixture(1); s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts = [key];
    const pending = start(s, c);
    expect(pending.pendingDecision?.optionIds).toEqual(["pay-clue", "skip"]);
    const valid = ok(choose(json(pending), c, "pay-clue"));
    expect(valid.privateState.silverKey?.discountUsedRound).toBeUndefined();
    const restored = json(pending); restored.privateState.silverKey!.discountUsedRound = 1;
    expect(choose(restored, c, "skip").ok).toBe(false);
  });
  it("rolls back payment and usage when the later seat cannot resolve Madness", () => {
    const { s, c } = fixture(), pending = start(s, c), before = structuredClone(pending);
    const result = executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["pay-silver-key"] }, c,
      { ...spellContext, drawToken: () => { throw Error("invalid draw"); } });
    expect(result).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
    expect(pending).toEqual(before);
    expect(pending.privateState.silverKey?.discountUsedRound).toBeUndefined();
    expect(ok(choose(json(pending), c, "pay-silver-key")).privateState.silverKey?.discountUsedRound).toBe(1);
  });
  const mutations: [string, (s: GameState, c: GameContent) => void][] = [
    ["missing binding", s => { delete (s.privateState.nightmares as unknown as Record<string, unknown>).paymentBinding; }],
    ["changed usage", s => { s.privateState.silverKey!.discountUsedRound = 1; }],
    ["missing usage", s => { delete s.privateState.silverKey; }],
    ["round", s => { s.turnNumber++; }],
    ["conserved transfer to deck", s => { s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts = [key]; }],
    ["duplicate Key", s => { s.privateState.deckOrderById.artifacts!.push(key); }],
    ["definition", (_s, c) => { c.artifacts = [{ ...c.artifacts![0]!, traits: ["item", "magical", "magical"] }]; }],
    ["source removed entirely", (s, c) => { s.players[0]!.artifactIds = []; c.artifacts = []; }],
    ["valid Clue transfer", s => { s.privateState.tokenPoolById.clues = []; s.privateState.tokenPoolById["held_clues:host"] = ["clue"]; s.players[0]!.clues = 1; }],
    ["Sanity", s => { s.players[0]!.sanity = 4; }],
    ["remaining seats", s => { s.privateState.nightmares!.remainingPlayerIds = []; }],
    ["labels", s => { s.pendingDecision!.optionLabels = { skip: "forged" }; }],
  ];
  it.each(mutations)("rejects restored %s even on decline before RNG", (_name, mutate) => {
    const { s, c } = fixture(), pending = json(start(s, c)); mutate(pending, c);
    const before = structuredClone(pending);
    const result = executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["skip"] }, c,
      { ...spellContext, rollDie: () => { throw Error("unexpected RNG"); }, shuffle: () => { throw Error("unexpected shuffle"); } });
    expect(result.ok).toBe(false); expect(pending).toEqual(before);
  });
  it("rejects a missing production ledger before any initial effects", () => {
    const { s, c } = fixture(); delete s.privateState.silverKey;
    expect(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, spellContext).ok).toBe(false);
  });
  it("rejects malformed catalog even when Key is in its deck", () => {
    const { s, c } = fixture(1); s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts = [key];
    c.artifacts = [{ ...c.artifacts![0]!, engineEffects: [] }];
    expect(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, spellContext).ok).toBe(false);
  });
});
