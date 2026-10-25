import { describe, it, expect } from "vitest";
import {
  createLobby,
  executeCommand,
  createDeterministicEngineContext,
  projectPublicState,
  type GameState,
  type GameContent,
  type CommandResult,
} from "../src/index.js";
function fixture(count = 3) {
  const s = createLobby(["host", "guest", "third"].slice(0, count));
  Object.assign(s, {
    phase: "mythos",
    leadInvestigatorId: "host",
    activePlayerId: "guest",
    ancientOneId: "azathoth",
    doom: 8,
    currentMythosCardId: "mythos_yellow_12",
    currentMythosIconIndex: 3,
    activeMysteryId: "m3",
    completedMysteryIds: ["m1", "m2"],
    mysteryProgress: 1,
    mysteryTarget: 3,
  });
  s.players.forEach((p) =>
    Object.assign(p, {
      investigatorId: "jim_culver",
      locationId: "arkham",
      health: 7,
      sanity: 5,
      clues: 1,
    }),
  );
  s.privateState.deckOrderById = { mythos: [], mysteries: ["m4"] };
  s.privateState.tokenPoolById = {
    clues: [1, 2, 3, 4].slice(count).map((n) => `c${n}`),
    clue_discard: [],
  };
  s.players.forEach(
    (p, i) =>
      (s.privateState.tokenPoolById[`held_clues:${p.id}`] = [`c${i + 1}`]),
  );
  const c = {
    map: { locationTypes: { arkham: "city" }, adjacentLocationIds: {} },
    investigators: {},
    assets: [],
    mysteryIdsByAncientOne: { azathoth: ["m1", "m2", "m3", "m4"] },
    mysteryTargetsById: {},
    clues: [1, 2, 3, 4].map((n) => ({ id: `c${n}`, locationId: "arkham" })),
    mythosCards: [
      {
        id: "mythos_yellow_12",
        color: "yellow",
        icons: [
          { type: "advance_omen" },
          { type: "resolve_reckoning" },
          { type: "spawn_gates" },
        ],
        effect: { type: "group_pay_clues_or_return_solved_mystery" },
      },
    ],
  } as unknown as GameContent;
  return { s, c };
}
const ctx = () =>
  createDeterministicEngineContext({
    ids: ["choice"],
    shuffleIndexes: [0, 0, 0],
  });
function ok(r: CommandResult) {
  if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`);
  return r;
}
function start(s: GameState, c: GameContent) {
  return executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, ctx());
}
function resolve(
  s: GameState,
  c: GameContent,
  choices: string[],
  actor = "host",
  random = ctx(),
) {
  return executeCommand(
    s,
    actor,
    {
      type: "RESOLVE_DECISION",
      decisionId: s.pendingDecision!.id,
      selectedOptionIds: choices,
    },
    c,
    random,
  );
}
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
describe("All For Nothing", () => {
  it("offers private Lead group choices without physical clue identities", () => {
    const { s, c } = fixture();
    const r = ok(start(s, c));
    expect(r.state.pendingDecision?.optionIds).toContain("pay:guest:1");
    expect(JSON.stringify(r.state.pendingDecision)).not.toContain("c2");
    expect(JSON.stringify(projectPublicState(r.state))).not.toContain(
      "pay:guest",
    );
  });
  it("atomically spends rounded-up group contributions from different spaces", () => {
    const { s, c } = fixture();
    s.players[1]!.locationId = "rome";
    const r = ok(
      resolve(ok(start(s, c)).state, c, ["pay:host:1", "pay:guest:1"]),
    );
    expect(r.state.players.map((p) => p.clues)).toEqual([0, 0, 1]);
    expect(r.state.privateState.tokenPoolById.clue_discard).toEqual([
      "c1",
      "c2",
    ]);
    expect(r.state.completedMysteryIds).toEqual(["m1", "m2"]);
    expect(r.state.replacementWindow).toBe(true);
    expect(s.players[0]!.clues).toBe(1);
  });
  it.each(["m1", "m2"])(
    "returns selected %s with no payment and active progress unchanged",
    (id) => {
      const { s, c } = fixture();
      const r = ok(resolve(json(ok(start(s, c)).state), c, [`return:${id}`]));
      expect(r.state.completedMysteryIds).not.toContain(id);
      expect(r.state.privateState.deckOrderById.mysteries?.sort()).toEqual(
        ["m4", id].sort(),
      );
      expect(r.state.activeMysteryId).toBe("m3");
      expect(r.state.mysteryProgress).toBe(1);
      expect(r.state.players.map((p) => p.clues)).toEqual([1, 1, 1]);
    },
  );
  it("uses shared Norman substitution without a physical Clue and cannot reuse it", () => {
    const { s, c } = fixture(2);
    s.players[1]!.investigatorId = "norman_withers";
    s.players[1]!.clues = 0;
    s.privateState.tokenPoolById["held_clues:guest"] = [];
    s.privateState.tokenPoolById.clues!.push("c2");
    const r = ok(resolve(ok(start(s, c)).state, c, ["sanity:guest"]));
    expect(r.state.players[1]!.sanity).toBe(4);
    expect(
      r.state.privateState.investigatorAbilityUsage?.normanClueSubstitutions,
    ).toHaveLength(1);
  });
  it.each(["last", "used"])(
    "omits unavailable Norman payment: %s",
    (reason) => {
      const { s, c } = fixture(2);
      s.players[1]!.investigatorId = "norman_withers";
      if (reason === "last") s.players[1]!.sanity = 1;
      else {
        s.privateState.investigatorAbilityUsageVersion = 1;
        s.privateState.investigatorAbilityUsage = {
          schemaVersion: 1,
          normanClueSubstitutions: [
            {
              playerId: "guest",
              investigatorId: "norman_withers",
              round: s.turnNumber,
            },
          ],
        };
      }
      expect(ok(start(s, c)).state.pendingDecision?.optionIds).not.toContain(
        "sanity:guest",
      );
    },
  );
  it.each([
    ["pay:host:1"],
    ["pay:host:1", "pay:guest:1", "pay:third:1"],
    ["return:m1", "pay:host:1"],
    ["return:m1", "return:m2"],
  ])("rejects non-exact or mixed selection %j", (choices) => {
    const { s, c } = fixture();
    const pending = ok(start(s, c)).state;
    expect(resolve(pending, c, choices).ok).toBe(false);
    expect(pending.players[0]!.clues).toBe(1);
  });
  it("rejects guest ownership and stale replay", () => {
    const { s, c } = fixture();
    const pending = ok(start(s, c)).state;
    expect(resolve(pending, c, ["return:m1"], "guest").ok).toBe(false);
    const done = ok(resolve(pending, c, ["return:m1"])).state;
    expect(
      executeCommand(
        done,
        "host",
        {
          type: "RESOLVE_DECISION",
          decisionId: pending.pendingDecision!.id,
          selectedOptionIds: ["return:m1"],
        },
        c,
        ctx(),
      ).ok,
    ).toBe(false);
  });
  it.each([
    "card",
    "cursor",
    "lead",
    "seats",
    "round",
    "completed",
    "deck",
    "active",
    "decision",
    "options",
    "clue",
  ])("rejects restored substitution %s", (kind) => {
    const { s, c } = fixture();
    const p = json(ok(start(s, c)).state);
    if (kind === "card") p.currentMythosCardId = "other";
    if (kind === "cursor") p.currentMythosIconIndex = 2;
    if (kind === "lead") p.leadInvestigatorId = "guest";
    if (kind === "seats") p.players.reverse();
    if (kind === "round") p.turnNumber++;
    if (kind === "completed") p.completedMysteryIds.reverse();
    if (kind === "deck") p.privateState.deckOrderById.mysteries = [];
    if (kind === "active") p.activeMysteryId = "m4";
    if (kind === "decision") p.pendingDecision!.id = "substitute";
    if (kind === "options") p.pendingDecision!.optionIds.pop();
    if (kind === "clue")
      p.privateState.tokenPoolById["held_clues:guest"] = ["c1"];
    expect(resolve(p, c, ["return:m1"]).ok).toBe(false);
  });
  it("rejects missing checkpoint even on return", () => {
    const { s, c } = fixture();
    const p = json(ok(start(s, c)).state);
    delete (p.privateState as unknown as Record<string, unknown>).allForNothing;
    expect(resolve(p, c, ["return:m1"]).ok).toBe(false);
  });
  it.each(["duplicate", "missing", "foreign"])(
    "rejects invalid physical Mystery %s",
    (kind) => {
      const { s, c } = fixture();
      s.privateState.deckOrderById.mysteries =
        kind === "duplicate"
          ? ["m1", "m4"]
          : kind === "missing"
            ? []
            : ["foreign"];
      expect(start(s, c).ok).toBe(false);
    },
  );
  it("no solved Mysteries advances Doom without decision or clue payment", () => {
    const { s, c } = fixture();
    s.completedMysteryIds = [];
    s.privateState.deckOrderById.mysteries = ["m1", "m2", "m4"];
    const r = ok(start(s, c));
    expect(r.state.doom).toBe(7);
    expect(r.state.pendingDecision).toBeUndefined();
    expect(r.state.replacementWindow).toBe(true);
  });
  it("no-solved zero Doom loses for Azathoth and rejects other awakening", () => {
    const { s, c } = fixture();
    s.completedMysteryIds = [];
    s.privateState.deckOrderById.mysteries = ["m1", "m2", "m4"];
    s.doom = 1;
    expect(ok(start(s, c)).state.gameResult).toBe("investigators_lose");
    s.ancientOneId = "cthulhu";
    c.mysteryIdsByAncientOne = { cthulhu: ["m1", "m2", "m3", "m4"] };
    expect(start(s, c)).toMatchObject({
      ok: false,
      error: { code: "AWAKENING_UNSUPPORTED" },
    });
  });
  it("rejects malformed shuffle and rolls RNG back after failure", () => {
    const { s, c } = fixture();
    const p = ok(start(s, c)).state;
    let rolled = false;
    const random = {
      ...ctx(),
      shuffle: () => {
        rolled = true;
        return ["m1", "m1"];
      },
    };
    expect(resolve(p, c, ["return:m1"], "host", random).ok).toBe(false);
    expect(rolled).toBe(true);
    expect(p.completedMysteryIds).toEqual(["m1", "m2"]);
  });
  it("excludes defeated and eliminated contributors but counts all seats", () => {
    const { s, c } = fixture();
    s.players[1]!.defeated = true;
    s.players[2]!.eliminated = true;
    const p = ok(start(s, c)).state;
    expect(p.pendingDecision!.optionIds).toEqual(["return:m1", "return:m2"]);
  });
  it("recycles paid physical Clues only when the pool is empty", () => {
    const { s, c } = fixture();
    s.privateState.tokenPoolById.clues = [];
    s.privateState.tokenPoolById.clue_discard = ["c4"];
    const r = ok(
      resolve(ok(start(s, c)).state, c, ["pay:host:1", "pay:guest:1"]),
    );
    expect(r.state.privateState.tokenPoolById.clue_discard).toEqual([]);
    expect(r.state.privateState.tokenPoolById.clues?.sort()).toEqual([
      "c1",
      "c2",
      "c4",
    ]);
  });
  it("cannot partially pay or spend Norman sanity when payment recycling fails", () => {
    const { s, c } = fixture();
    s.players[1]!.investigatorId = "norman_withers";
    s.privateState.tokenPoolById.clues = [];
    s.privateState.tokenPoolById.clue_discard = ["c4"];
    const pending = ok(start(s, c)).state;
    const before = json(pending);
    const random = { ...ctx(), shuffle: () => ["c4", "c4"] };
    expect(
      resolve(pending, c, ["pay:host:1", "sanity:guest"], "host", random).ok,
    ).toBe(false);
    expect(pending).toEqual(before);
  });
  it("round-trip payment honors Norman usage from another context", () => {
    const { s, c } = fixture();
    s.players[1]!.investigatorId = "norman_withers";
    const pending = json(ok(start(s, c)).state);
    const r = ok(resolve(pending, c, ["pay:host:1", "sanity:guest"]));
    expect(r.state.players.map((p) => p.clues)).toEqual([0, 1, 1]);
    expect(r.state.players[1]!.sanity).toBe(4);
    expect(
      r.state.privateState.investigatorAbilityUsage?.normanClueSubstitutions[0],
    ).toMatchObject({ playerId: "guest", round: s.turnNumber });
    expect(
      r.events.filter((e) => e.type === "MYTHOS_GROUP_PAYMENT"),
    ).toHaveLength(2);
  });
  it("supports single-investigator rounded-up payment", () => {
    const { s, c } = fixture(1);
    const r = ok(resolve(ok(start(s, c)).state, c, ["pay:host:1"]));
    expect(r.state.players[0]!.clues).toBe(0);
    expect(r.state.completedMysteryIds).toHaveLength(2);
  });
  it("can pay multiple physical Clues from one contributor", () => {
    const { s, c } = fixture();
    s.players[0]!.clues = 2;
    s.privateState.tokenPoolById["held_clues:host"]!.push("c4");
    s.privateState.tokenPoolById.clues = [];
    const r = ok(
      resolve(ok(start(s, c)).state, c, ["pay:host:1", "pay:host:2"]),
    );
    expect(r.state.players.map((p) => p.clues)).toEqual([0, 1, 1]);
    expect(r.state.privateState.tokenPoolById.clues?.sort()).toEqual([
      "c1",
      "c4",
    ]);
  });
  it("rejects missing physical Clues before opening a choice", () => {
    const { s, c } = fixture();
    s.privateState.tokenPoolById.clues = [];
    expect(start(s, c).ok).toBe(false);
  });
  it("restores RNG cursor after a late failure", () => {
    const { s, c } = fixture();
    const pending = ok(start(s, c)).state;
    const random = createDeterministicEngineContext({ shuffleIndexes: [0] });
    const original = random.shuffle;
    random.shuffle = (items) => {
      original(items);
      throw new Error("late failure");
    };
    expect(resolve(pending, c, ["return:m1"], "host", random).ok).toBe(false);
    random.shuffle = original;
    expect(
      ok(resolve(pending, c, ["return:m1"], "host", random)).state
        .completedMysteryIds,
    ).toEqual(["m2"]);
  });
});
