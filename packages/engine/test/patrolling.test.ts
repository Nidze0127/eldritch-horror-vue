import { describe, expect, it, vi } from "vitest";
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
describe("Patrolling the Border", () => {
  it("Lead chooses a living investigator after icons and activation follows delay only", () => {
    const initial = fixture(),
      s = run(initial);
    expect(s.pendingDecision?.optionIds).toEqual(["host", "guest"]);
    expect(s.replacementWindow).toBeFalsy();
    expect(choose(s, ["guest"], content(), ctx(), "guest").ok).toBe(false);
    const done = ok(choose(json(s), ["guest"]));
    expect(done.players[1]!.delayed).toBe(true);
    expect(done.ongoingMythosCardIds).toEqual([source]);
    expect(done.currentMythosCardId).toBeUndefined();
    expect(done.replacementWindow).toBe(true);
    expect(initial.players[1]!.delayed).toBeFalsy();
  });
  for (const answer of ["accept", "refuse"])
    it(`entry Mark ${answer} precedes activation`, () => {
      const s = fixture();
      s.players[1]!.investigatorId = "mark_harrigan";
      const target = run(s),
        mark = ok(choose(target, ["guest"]));
      expect(mark.pendingDecision?.playerId).toBe("guest");
      expect(mark.pendingDecision?.optionIds).toEqual(["accept", "refuse"]);
      const done = ok(choose(json(mark), [answer]));
      expect(Boolean(done.players[1]!.delayed)).toBe(answer === "accept");
      expect(done.ongoingMythosCardIds).toEqual([source]);
    });
  it("tests all City seats and skips non-City, disposing once after the last", () => {
    const s = fixture(true);
    s.players[1]!.locationId = "sea";
    const done = run(s);
    expect(done.currentMythosCardId).toBe(yellow);
    expect(done.currentMythosIconIndex).toBe(2);
    expect(done.mythosDiscardIds).toEqual([source]);
    expect(done.ongoingMythosCardIds).toEqual([]);
  });
  it("disposes with no City seats without dice", () => {
    const s = fixture(true);
    s.players.forEach((p) => (p.locationId = "sea"));
    const random = ctx([]);
    expect(run(s, content(), random).currentMythosIconIndex).toBe(2);
  });
  it("failure delays then gains separate finite Detained cards", () => {
    const done = run(fixture(true), content(), ctx([1, 1, 1, 1]));
    expect(done.players.map((p) => p.delayed)).toEqual([true, true]);
    expect(done.players.map((p) => p.conditionIds)).toEqual([
      ["condition_detained_01"],
      ["condition_detained_02"],
    ]);
  });
  for (const delay of ["accept", "refuse"])
    for (const detained of ["accept", "refuse"])
      it(`Mark independently ${delay} delay / ${detained} Detained`, () => {
        const s = fixture(true);
        s.players[0]!.investigatorId = "mark_harrigan";
        s.players[1]!.locationId = "sea";
        const first = run(s, content(), ctx([1, 1]));
        expect(first.ongoingMythosCardIds).toEqual([source]);
        expect(first.currentMythosIconIndex).toBe(1);
        const second = ok(choose(json(first), [delay]));
        expect(second.pendingDecision?.optionIds).toEqual(["accept", "refuse"]);
        const done = ok(choose(json(second), [detained]));
        expect(Boolean(done.players[0]!.delayed)).toBe(delay === "accept");
        expect(done.players[0]!.conditionIds).toHaveLength(
          detained === "accept" ? 1 : 0,
        );
        expect(done.currentMythosIconIndex).toBe(2);
      });
  for (const held of [true, false])
    it(`already held or exhausted supply remains valid ${held}`, () => {
      const s = fixture(true);
      s.privateState.tokenPoolById["condition:detained"] = [];
      if (held) s.players[0]!.conditionIds = ["condition_detained_01"];
      const done = run(s, content(), ctx([1, 1, 1, 1]));
      expect(done.players[0]!.delayed).toBe(true);
      expect(done.players[0]!.conditionIds).toHaveLength(held ? 1 : 0);
      expect(done.currentMythosIconIndex).toBe(2);
    });
  it("restores owner Clue rerolls with original yellow source and retains green17 until both seats", () => {
    const s = fixture(true);
    s.players[0]!.clues = 1;
    s.privateState.tokenPoolById.clues!.shift();
    s.privateState.tokenPoolById["held_clues:host"] = ["clue1"];
    const waiting = run(s, content(), ctx([1, 1]));
    expect(waiting.stateVersion).toBe(s.stateVersion + 1);
    expect(waiting.activeTest?.skill).toBe("observation");
    expect(waiting.currentMythosCardId).toBe(yellow);
    expect(waiting.currentMythosIconIndex).toBe(1);
    expect(JSON.stringify(projectPublicState(waiting))).not.toContain(
      "remainingPlayerIds",
    );
    const reroll = waiting.pendingDecision!.optionIds.find((id) =>
      id.startsWith("die-"),
    )!;
    const done = ok(choose(json(waiting), [reroll], content(), ctx([6, 5, 5])));
    const finish = done.pendingDecision
      ? ok(choose(done, [], content(), ctx([5, 5])))
      : done;
    expect(finish.players[0]!.clues).toBe(0);
    expect(finish.players[0]!.conditionIds).toEqual([]);
    expect(finish.currentMythosIconIndex).toBe(2);
  });
  for (const mutate of [
    "source",
    "pool",
    "seat",
    "cursor",
    "continuation",
    "missing-checkpoint",
    "overlap",
  ])
    it(`rejects restored ${mutate} tampering before RNG`, () => {
      const s = fixture(true);
      s.players[0]!.clues = 1;
      s.privateState.tokenPoolById.clues!.shift();
      s.privateState.tokenPoolById["held_clues:host"] = ["clue1"];
      const waiting = run(s, content(), ctx([1, 1]));
      const bad = json(waiting);
      if (mutate === "missing-checkpoint") {
        bad.privateState.patrolling = undefined;
        bad.activeTest!.sourceMythosCardId = undefined;
        bad.activeTest!.continuation = "condition_action";
      }
      if (mutate === "overlap") bad.mythosDiscardIds = [source];
      if (mutate === "source") bad.activeTest!.sourceMythosCardId = undefined;
      if (mutate === "pool") bad.activeTest!.dicePool++;
      if (mutate === "seat") bad.players.pop();
      if (mutate === "cursor") bad.currentMythosIconIndex = 2;
      if (mutate === "continuation")
        bad.activeTest!.continuation = "condition_action";
      const random = { ...ctx(), rollDie: vi.fn(() => 6) },
        before = structuredClone(bad);
      expect(choose(bad, [], content(), random).ok).toBe(false);
      expect(random.rollDie).not.toHaveBeenCalled();
      expect(bad).toEqual(before);
    });
  it("rejects counterfeit Detained catalog before rolling", () => {
    const c = content();
    c.conditions!.push({ id: "fake", kind: "detained" });
    const s = fixture(true),
      random = { ...ctx(), rollDie: vi.fn(() => 6) };
    expect(
      executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, random).ok,
    ).toBe(false);
    expect(random.rollDie).not.toHaveBeenCalled();
  });
  for (const order of [
    [source, "mythos_green_10", "mythos_green_15"],
    [source, "mythos_green_15", "mythos_green_10"],
    ["mythos_green_10", source, "mythos_green_15"],
    ["mythos_green_10", "mythos_green_15", source],
    ["mythos_green_15", source, "mythos_green_10"],
    ["mythos_green_15", "mythos_green_10", source],
  ])
    it(`successive Lead ordering ${order.join(",")}`, () => {
      const s = fixture(true);
      s.players.forEach((p) => (p.locationId = "sea"));
      s.ongoingMythosCardIds = [source, "mythos_green_10", "mythos_green_15"];
      s.privateState.deckOrderById.assets = [];
      const first = run(s);
      const second = ok(choose(json(first), [order[0]!]));
      expect(second.pendingDecision?.optionIds).toEqual(
        s.ongoingMythosCardIds.filter((id) => id !== order[0]),
      );
      expect(second.currentMythosIconIndex).toBe(1);
      const done = ok(choose(json(second), [order[1]!]));
      expect(done.mythosDiscardIds).toEqual(order);
      expect(done.currentMythosIconIndex).toBe(2);
    });
  it("rejects restored counterfeit supply even during a Clue test before RNG", () => {
    const s = fixture(true);
    s.players[0]!.clues = 1;
    s.privateState.tokenPoolById["held_clues:host"] = [
      s.privateState.tokenPoolById.clues!.shift()!,
    ];
    const waiting = run(s, content(), ctx([1, 1]));
    waiting.privateState.tokenPoolById["condition:detained"] = ["counterfeit"];
    const random = { ...ctx(), rollDie: vi.fn(() => 6) };
    expect(choose(waiting, ["die-0"], content(), random).ok).toBe(false);
    expect(random.rollDie).not.toHaveBeenCalled();
  });

  it("uses improved Observation pool and waits for all Ongoing before Blessed", () => {
    const s = fixture(true),
      c = content();
    s.players[0]!.skillImprovements.observation = 1;
    s.players[0]!.clues = 1;
    s.privateState.tokenPoolById["held_clues:host"] = [
      s.privateState.tokenPoolById.clues!.shift()!,
    ];
    s.players[0]!.conditionIds = ["condition_blessed_01"];
    c.conditions!.push({ id: "condition_blessed_01", kind: "blessed" });
    s.privateState.tokenPoolById["condition:blessed"] = [];
    s.ongoingMythosCardIds = [source, "mythos_green_10", "mythos_green_15"];
    s.privateState.deckOrderById.assets = [];
    const ordering = run(s, c),
      test = ok(choose(ordering, [source], c, ctx([4, 4, 4])));
    expect(test.activeTest?.dicePool).toBe(3);
    expect(test.players[0]!.conditionIds).toEqual(["condition_blessed_01"]);
    const remainder = ok(choose(test, [], c, ctx([5, 5])));
    expect(remainder.pendingDecision?.kind).toBe("choose_mythos_reckoning");
    expect(remainder.players[0]!.conditionIds).toEqual([
      "condition_blessed_01",
    ]);
    const done = ok(choose(remainder, ["mythos_green_15"], c, ctx([1])));
    expect(done.players[0]!.conditionIds).toEqual([]);
    expect(done.currentMythosIconIndex).toBe(2);
  });
  it("keeps already Delayed Mark's independent Detained choice", () => {
    const s = fixture(true);
    s.players[0]!.investigatorId = "mark_harrigan";
    s.players[0]!.delayed = true;
    s.players[1]!.locationId = "sea";
    const waiting = run(s, content(), ctx([1, 1]));
    expect(waiting.pendingDecision?.prompt).toContain("Detained");
    const done = ok(choose(waiting, ["refuse"]));
    expect(done.players[0]!.delayed).toBe(true);
    expect(done.players[0]!.conditionIds).toEqual([]);
  });
});
