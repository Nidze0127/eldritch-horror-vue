import { describe, expect, it } from "vitest";
import { createLobby, executeCommand, createDeterministicEngineContext, type GameContent, type GameState } from "../src/index.js";

function fixture(conditionIds: string[] = []) {
  const content: GameContent = {
    map: { routes: [], adjacentLocationIds: {}, locationTypes: { arkham: "city" } },
    investigators: { jim_culver: { startingLocationId: "arkham", health: 7, sanity: 5,
      skills: { lore: 2, influence: 2, observation: 2, strength: 2, will: 2 }, startingAssetIds: [], startingClues: 0 } },
    assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
    clues: [{ id: "a", locationId: "arkham" }, { id: "b", locationId: "arkham" }],
  };
  const state = createLobby(["host", "guest"]);
  Object.assign(state, { phase: "action", activePlayerId: "host", actionsRemaining: 2 });
  Object.assign(state.players[0]!, { investigatorId: "jim_culver", locationId: "arkham", clues: 1, health: 7, sanity: 5, conditionIds });
  state.reserveAssetIds = [];
  state.privateState.deckOrderById.assets = [];
  state.privateState.tokenPoolById = { clues: ["b"], "held_clues:host": ["a"] };
  const result = executeCommand(state, "host", { type: "ACQUIRE_ASSETS" }, content,
    createDeterministicEngineContext({ dice: [1, 2], ids: ["test", "decision"] }));
  if (!result.ok) throw Error(result.error.message);
  expect(result.state.pendingDecision?.optionIds).toEqual(["die-0", "die-1"]);
  return { state: JSON.parse(JSON.stringify(result.state)) as GameState, content };
}
function pay(state: GameState, content: GameContent, actor = "host") {
  const random = createDeterministicEngineContext({ dice: [6], ids: ["after"] });
  const result = executeCommand(state, actor, { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id,
    selectedOptionIds: ["die-0"] }, content, random);
  return { result, random };
}

describe("shared paid reroll physical conservation", () => {
  const corruptions: [string, (s: GameState, c: GameContent) => void][] = [
    ["missing reserve token", s => { s.privateState.tokenPoolById.clues = []; }],
    ["missing reserve zone", s => { delete s.privateState.tokenPoolById.clues; }],
    ["duplicate held token", s => { s.privateState.tokenPoolById["held_clues:host"] = ["b"]; }],
    ["foreign held token", s => { s.privateState.tokenPoolById["held_clues:host"] = ["foreign"]; }],
    ["held count mismatch", s => { s.players[0]!.clues = 2; }],
    ["duplicate canonical definition", (_s, c) => { c.clues!.push({ ...c.clues![0]! }); }],
    ["missing held zone", s => { delete s.privateState.tokenPoolById["held_clues:host"]; }],
    ["physical zones without catalog", (_s, c) => { delete c.clues; }],
    ["catalog without physical zones", s => { s.privateState.tokenPoolById = {}; }],
  ];
  it.each(corruptions)("rejects restored %s before payment or RNG", (_name, change) => {
    const { state, content } = fixture();
    change(state, content);
    const before = structuredClone(state), { result, random } = pay(state, content);
    expect(result).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
    expect(state).toEqual(before);
    expect(random.rollDie()).toBe(6);
  });
  it("spends exactly the held token and reports the recalculated result", () => {
    const { state, content } = fixture(), before = structuredClone(state);
    const { result } = pay(state, content);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.players[0]!.clues).toBe(0);
    expect(result.state.privateState.tokenPoolById).toEqual({ clues: ["b"], "held_clues:host": [], clue_discard: ["a"] });
    expect(result.events).toContainEqual({ type: "CLUE_SPENT_FOR_REROLL", testId: "test", playerId: "host", dieIndex: 0 });
    expect(result.events).toContainEqual({ type: "TEST_DIE_REROLLED", testId: "test", playerId: "host", dieIndex: 0, result: 6, successes: 1 });
    expect(state).toEqual(before);
  });
  it("preserves genuine no-catalog/no-physical-zone legacy payments", () => {
    const { state, content } = fixture();
    delete content.clues;
    state.privateState.tokenPoolById = {};
    const { result } = pay(state, content);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.players[0]!.clues).toBe(0);
    expect(result.state.privateState.tokenPoolById).toEqual({});
  });
  it.each(["clues", "clue_discard", "held_clues:host", "board_clue:marker", "defeated_clues:sheet"])(
    "does not treat a sole empty %s zone as count-only legacy payment", zone => {
      const { state, content } = fixture();
      delete content.clues;
      state.privateState.tokenPoolById = { [zone]: [] };
      const before = structuredClone(state), { result, random } = pay(state, content);
      expect(result).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
      expect(state).toEqual(before);
      expect(random.rollDie()).toBe(6);
    },
  );
  it("rejects another player's selection before payment and RNG", () => {
    const { state, content } = fixture(), before = structuredClone(state);
    const { result, random } = pay(state, content, "guest");
    expect(result.ok).toBe(false);
    expect(state).toEqual(before);
    expect(random.rollDie()).toBe(6);
  });
  it.each([
    [[], 5, 1], [["condition_blessed_01"], 4, 1], [["condition_cursed_01"], 5, 0],
  ] as [string[], number, number][])("retains %j success counting after payment", (conditions, die, successes) => {
    const { state, content } = fixture(conditions);
    const result = executeCommand(state, "host", { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id,
      selectedOptionIds: ["die-0"] }, content, createDeterministicEngineContext({ dice: [die], ids: ["next"] }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.events).toContainEqual({ type: "TEST_DIE_REROLLED", testId: "test", playerId: "host", dieIndex: 0, result: die, successes });
    expect(result.state.players[0]!.clues).toBe(0);
    expect(result.state.privateState.tokenPoolById.clue_discard).toEqual(["a"]);
    const before = structuredClone(result.state), random = createDeterministicEngineContext({ dice: [2] });
    expect(executeCommand(result.state, "host", { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id,
      selectedOptionIds: ["die-0"] }, content, random).ok).toBe(false);
    expect(result.state).toEqual(before);
    expect(random.rollDie()).toBe(2);
  });
});
