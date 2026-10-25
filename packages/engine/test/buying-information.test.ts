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
    assets: [],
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

describe("Buying Information", () => {
  for (const dice of [
    [1, 2],
    [5, 1],
    [5, 6],
  ])
    it(`awards ${dice.filter((n) => n >= 5).length} physical Clues once without spending actions`, () => {
      const before = fixture(),
        original = json(before),
        r = accepted(run(before, content(), ctx(dice)));
      expect(r.state.players[0]!.clues).toBe(dice.filter((n) => n >= 5).length);
      expect(
        r.state.privateState.tokenPoolById["held_clues:host"],
      ).toHaveLength(r.state.players[0]!.clues);
      expect(r.state.stateVersion).toBe(8);
      expect(r.state.actionsRemaining).toBe(0);
      expect(r.state.activeTest).toBeUndefined();
      expect(r.state.currentMythosCardId).toBeUndefined();
      expect(r.state.replacementWindow).toBe(true);
      expect(r.events.find((e) => e.type === "TEST_RESOLVED")).toMatchObject({
        successes: dice.filter((n) => n >= 5).length,
        continuation: "mythos_buying_information",
      });
      expect(before).toEqual(original);
      expect(run(r.state)).toMatchObject({ ok: false });
      expect(JSON.stringify(projectPublicState(r.state))).not.toMatch(
        /held_clues|tokenPoolById|clue[1-4]/,
      );
    });
  it("uses only available supply including recycled discard", () => {
    const c = content(),
      s = fixture();
    c.clues = c.clues!.slice(0, 1);
    s.privateState.tokenPoolById.clues = [];
    s.privateState.tokenPoolById.clue_discard = ["clue1"];
    const r = accepted(run(s, c));
    expect(r.state.players[0]!.clues).toBe(1);
    expect(r.state.privateState.tokenPoolById.clue_discard).toEqual([]);
  });
  it("accepts a valid empty supply", () => {
    const c = content(),
      s = fixture();
    c.clues = [];
    s.privateState.tokenPoolById.clues = [];
    expect(accepted(run(s, c)).state.players[0]!.clues).toBe(0);
  });
  it("keeps the original card until owner rerolls then awards the final result after JSON", () => {
    const s = withClue(fixture()),
      c = content(),
      random = ctx([1, 5, 6]);
    const open = accepted(run(s, c, random)).state;
    expect(open.currentMythosCardId).toBe("mythos_green_01");
    expect(open.players[0]!.clues).toBe(1);
    expect(open.activeTest).toMatchObject({
      skill: "influence",
      sourceMythosCardId: "mythos_green_01",
      continuation: "mythos_buying_information",
    });
    expect(resolve(json(open), [], c, random, "guest")).toMatchObject({
      ok: false,
    });
    const r = accepted(resolve(json(open), ["die-0"], c, random));
    expect(r.state.players[0]!.clues).toBe(2);
    expect(r.state.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);
    expect(r.state.currentMythosCardId).toBeUndefined();
    expect(r.state.stateVersion).toBe(9);
  });
  it("declines rerolls and gains no reward for a failed test", () => {
    const c = content(),
      r = accepted(run(withClue(fixture()), c, ctx([1, 2])));
    expect(
      accepted(resolve(json(r.state), [], c)).state.players[0]!.clues,
    ).toBe(1);
  });
  for (const bad of [
    "card",
    "cursor",
    "lead",
    "skill",
    "successes",
    "dice",
    "threshold",
    "option",
    "clues",
    "pool",
    "used source",
  ] as const)
    it(`rejects restored ${bad} tampering before effects`, () => {
      const c = content(),
        s = json(accepted(run(withClue(fixture()), c, ctx([1, 5]))).state);
      if (bad === "pool") {
        s.activeTest!.dice.push(6);
        s.activeTest!.dicePool++;
        s.activeTest!.successes++;
      }
      if (bad === "used source") s.activeTest!.usedRerollAssetIds = ["foreign"];
      if (bad === "card") s.activeTest!.sourceMythosCardId = "other";
      if (bad === "cursor") s.currentMythosIconIndex = 4;
      if (bad === "lead") s.leadInvestigatorId = "guest";
      if (bad === "skill") s.activeTest!.skill = "will";
      if (bad === "successes") s.activeTest!.successes = 9;
      if (bad === "dice") s.activeTest!.dice[0] = 7;
      if (bad === "threshold") s.activeTest!.successThreshold = 1;
      if (bad === "option")
        s.pendingDecision!.optionIds = ["asset-reroll:foreign:0"];
      if (bad === "clues") s.privateState.tokenPoolById.clues!.push("clue1");
      const original = json(s);
      expect(resolve(s, [], c)).toMatchObject({ ok: false });
      expect(s).toEqual(original);
    });
  for (const bad of [
    "cursor",
    "clues",
    "unknown Asset",
    "Norman",
    "Trish",
    "Lola",
  ] as const)
    it(`preflights ${bad} before RNG`, () => {
      const c = content(),
        s = fixture();
      if (bad === "cursor") s.currentMythosIconIndex = 5;
      if (bad === "clues") s.privateState.tokenPoolById.clues!.push("clue1");
      if (bad === "unknown Asset") s.players[0]!.assetIds = ["foreign"];
      if (bad === "Norman") s.players[0]!.investigatorId = "norman_withers";
      if (bad === "Trish") {
        withClue(s);
        s.players[1]!.investigatorId = "trish_scarborough";
      }
      if (bad === "Lola") s.players[1]!.investigatorId = "lola_hayes";
      const random = ctx();
      expect(run(s, c, random)).toMatchObject({ ok: false });
      expect(random.rollDie()).toBe(5);
      expect(random.createId()).toBe("test");
    });
  it("rolls back dice/IDs and state on failed reward and retries deterministically", () => {
    const c = content(),
      s = fixture(),
      random = createDeterministicEngineContext({
        dice: [5, 6],
        tokenIndexes: [0],
        ids: ["original-test"],
      });
    const original = json(s);
    expect(run(s, c, random)).toMatchObject({ ok: false });
    expect(s).toEqual(original);
    c.clues = c.clues!.slice(0, 1);
    s.privateState.tokenPoolById.clues = ["clue1"];
    const r = accepted(run(s, c, random));
    expect(r.events.find((e) => e.type === "TEST_ROLLED")).toMatchObject({
      testId: "original-test",
      dice: [5, 6],
    });
  });
  it("uses supported city aura, generic skill bonus and Blessed threshold", () => {
    const c = content(),
      s = fixture();
    c.assets = [
      {
        id: "bonus",
        value: 1,
        nonCombatEncounterSupport: "skill_test",
        engineEffects: [{ type: "skill_bonus", skill: "influence", amount: 1 }],
      },
      {
        id: "guide",
        value: 1,
        nonCombatEncounterSupport: "city_test_aura",
        engineEffects: [{ type: "city_test_aura", amount: 1 }],
      },
    ];
    s.players[0]!.assetIds = ["bonus"];
    s.players[1]!.assetIds = ["guide"];
    s.players[0]!.conditionIds = ["condition_blessed_01"];
    const r = accepted(run(s, c, ctx([4, 4, 4, 4])));
    expect(r.state.players[0]!.clues).toBe(4);
  });
  it("uses a physical supported Asset reroll only once", () => {
    const c = content(),
      s = fixture();
    c.assets = [
      {
        id: "reroll",
        value: 1,
        nonCombatEncounterSupport: "skill_test",
        engineEffects: [{ type: "test_reroll", skill: "influence" }],
      },
    ];
    s.players[0]!.assetIds = ["reroll"];
    const random = ctx([1, 1, 6]),
      open = accepted(run(s, c, random)).state;
    const r = accepted(
      resolve(json(open), ["asset-reroll:reroll:0"], c, random),
    );
    expect(r.state.players[0]!.clues).toBe(1);
    expect(r.state.currentMythosCardId).toBeUndefined();
  });
  it("rejects a restored test relabeled as acquisition after stripping its source", () => {
    const c = content(), s = json(accepted(run(withClue(fixture()), c, ctx([1, 5]))).state);
    delete s.activeTest!.sourceMythosCardId;
    s.activeTest!.continuation = "acquire_assets";
    expect(resolve(s, [], c)).toMatchObject({ ok: false, error: { code: "MYTHOS_CONTENT_MISSING" } });
  });
  it("rejects a restored decision with its test removed", () => {
    const c = content(), s = json(accepted(run(withClue(fixture()), c, ctx([1, 5]))).state);
    delete s.activeTest;
    expect(resolve(s, [], c)).toMatchObject({ ok: false, error: { code: "MYTHOS_CONTENT_MISSING" } });
  });
  it("only the Lead can begin", () =>
    expect(run(fixture(), content(), ctx(), "guest")).toMatchObject({
      ok: false,
      error: { code: "WRONG_PHASE" },
    }));
});
