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
describe("Arrests Made in Murder Case", () => {
  for (const stage of ["start", "discard", "reroll", "mark"] as const) {
    for (const corruption of [
      "counterfeit",
      "retagged",
      "missing",
      "duplicate",
      "ambiguous",
      "double-held",
    ] as const) {
      it(`rejects ${corruption} Detained inventory at ${stage} before effects or randomness`, () => {
        const c = content();
        let s = fixture();
        if (stage === "mark") {
          c.investigators.mark_harrigan = { ...c.investigators.jim_culver! };
          s.players[0]!.investigatorId = "mark_harrigan";
        }
        if (stage === "reroll") {
          s.players[0]!.clues = 1;
          s.privateState.tokenPoolById["held_clues:host"] = [
            s.privateState.tokenPoolById.clues!.shift()!,
          ];
        }
        if (stage !== "start") s = accepted(run(s, c, ctx([1, 1]))).state;
        if (stage === "mark") s = accepted(resolve(s, ["gun"], c)).state;
        const cards = c.conditions!;
        if (corruption === "counterfeit") {
          cards.push({ ...cards[0]!, id: "counterfeit_detained" });
          s.privateState.tokenPoolById["condition:detained"] = [
            "counterfeit_detained",
          ];
        } else if (corruption === "retagged") {
          cards[0] = { ...cards[0]!, kind: "debt" };
          s.privateState.tokenPoolById["condition:detained"] = [
            "condition_detained_02",
            "condition_detained_03",
          ];
          s.players[1]!.conditionIds = ["condition_detained_01"];
        } else if (corruption === "missing") {
          cards.shift();
          s.privateState.tokenPoolById["condition:detained"] = [
            "condition_detained_02",
            "condition_detained_03",
          ];
        } else if (corruption === "duplicate") cards.push({ ...cards[0]! });
        else if (corruption === "ambiguous")
          cards.push({ ...cards[0]!, kind: "debt" });
        else {
          s.privateState.tokenPoolById["condition:detained"] = [
            "condition_detained_03",
          ];
          s.players[1]!.conditionIds = [
            "condition_detained_01",
            "condition_detained_02",
          ];
        }
        s = json(s);
        const before = json(s);
        const random = createDeterministicEngineContext({
          dice: [],
          tokenIndexes: [],
          shuffleIndexes: [],
          ids: [],
        });
        const result =
          stage === "start"
            ? run(s, c, random)
            : resolve(
                s,
                stage === "discard"
                  ? ["gun"]
                  : stage === "mark"
                    ? ["accept"]
                    : [],
                c,
                random,
              );
        expect(result.ok).toBe(false);
        if (!result.ok)
          expect(result.error.code).toBe("MYTHOS_CONTENT_MISSING");
        expect(s).toEqual(before);
      });
    }
  }

  it("success finishes once without discard, Detained or action cost", () => {
    const s = fixture(),
      r = accepted(run(s));
    expect(r.state.currentMythosCardId).toBeUndefined();
    expect(r.state.players[0]!.assetIds).toEqual(["gun"]);
    expect(r.state.players[0]!.conditionIds).toEqual([]);
    expect(r.events.filter((e) => e.type === "TEST_RESOLVED")).toHaveLength(1);
    expect(s.currentMythosCardId).toBe("mythos_yellow_15");
  });
  it("failure offers compulsory Weapon discard and gains a private Detained copy", () => {
    const s = accepted(run(fixture(), content(), ctx([1, 2]))).state;
    expect(s.pendingDecision?.optionIds).toEqual(["gun"]);
    const r = accepted(resolve(json(s), ["gun"]));
    expect(r.state.players[0]!.assetIds).toEqual([]);
    expect(r.state.assetDiscardIds).toContain("gun");
    expect(r.state.players[0]!.conditionIds).toEqual(["condition_detained_01"]);
    expect(r.state.currentMythosCardId).toBeUndefined();
    expect(JSON.stringify(projectPublicState(r.state))).not.toContain(
      "condition_detained_01",
    );
  });
  it("ignores non-City and non-Weapon seats but never filters Artifact Weapons", () => {
    const s = fixture();
    s.players[0]!.locationId = "sea";
    expect(
      accepted(run(s)).events.filter((e) => e.type === "TEST_ROLLED"),
    ).toHaveLength(0);
    const t = fixture();
    t.players[0]!.assetIds = [];
    t.players[0]!.artifactIds = ["artifact_weapon"];
    const c = content();
    c.artifacts = [
      { id: "artifact_weapon", traits: ["item", "weapon"], engineEffects: [] },
    ];
    t.privateState.deckOrderById.artifacts = [];
    expect(run(t, c)).toMatchObject({
      ok: false,
      error: { code: "MYTHOS_EFFECT_UNSUPPORTED" },
    });
  });
  it("rejects colleague resolution and changed physical weapon offers after JSON", () => {
    const s = accepted(run(fixture(), content(), ctx([1, 1]))).state;
    expect(resolve(s, ["gun"], content(), ctx(), "guest").ok).toBe(false);
    const t = json(s);
    t.assetDiscardIds.push("gun");
    expect(resolve(t, ["gun"]).ok).toBe(false);
    const u = json(s);
    u.pendingDecision!.optionIds = ["spare"];
    expect(resolve(u, ["spare"]).ok).toBe(false);
    const v = json(s);
    v.currentMythosCardId = "different";
    expect(resolve(v, ["gun"]).ok).toBe(false);
  });
  it("Mark refuses only Detained after discarding the Weapon", () => {
    const s = fixture(),
      c = content();
    c.investigators.mark_harrigan = c.investigators.jim_culver!;
    s.players[0]!.investigatorId = "mark_harrigan";
    const failed = accepted(run(s, c, ctx([1, 1]))).state;
    const discarded = accepted(resolve(failed, ["gun"], c)).state;
    expect(discarded.players[0]!.assetIds).toEqual([]);
    expect(discarded.pendingDecision?.optionIds).toEqual(["accept", "refuse"]);
    const refused = accepted(resolve(json(discarded), ["refuse"], c)).state;
    expect(refused.players[0]!.conditionIds).toEqual([]);
    expect(refused.currentMythosCardId).toBeUndefined();
    expect(
      accepted(resolve(json(discarded), ["accept"], c)).state.players[0]!
        .conditionIds,
    ).toHaveLength(1);
  });
  it("already-held and exhausted Detained do not repeat or block the discard", () => {
    for (const held of [true, false]) {
      const s = fixture();
      s.privateState.tokenPoolById["condition:detained"] = [];
      if (held) s.players[0]!.conditionIds = ["condition_detained_01"];
      const failed = accepted(run(s, content(), ctx([1, 1]))).state;
      const r = accepted(resolve(failed, ["gun"]));
      expect(r.state.players[0]!.assetIds).toEqual([]);
      expect(r.state.players[0]!.conditionIds).toHaveLength(held ? 1 : 0);
      expect(r.state.currentMythosCardId).toBeUndefined();
    }
  });
  it("resumes an owner-only ordinary clue reroll after JSON", () => {
    const s = fixture();
    s.players[0]!.clues = 1;
    s.privateState.tokenPoolById["held_clues:host"] = [
      s.privateState.tokenPoolById.clues!.shift()!,
    ];
    const rolled = accepted(run(s, content(), ctx([1, 1]))).state;
    expect(rolled.pendingDecision?.kind).toBe("select_rerolls");
    expect(resolve(rolled, ["die_0"], content(), ctx([6]), "guest").ok).toBe(
      false,
    );
    const r = accepted(resolve(json(rolled), [], content(), ctx()));
    expect(r.state.pendingDecision?.optionIds).toEqual(["gun"]);
    const tampered = json(rolled);
    tampered.activeTest!.sourceMythosCardId = undefined;
    tampered.activeTest!.continuation = "acquire_assets";
    expect(resolve(tampered, []).ok).toBe(false);
  });
  it("recycles an empty Asset deck without refilling Reserve", () => {
    const s = fixture();
    s.privateState.deckOrderById.assets = [];
    const failed = accepted(run(s, content(), ctx([1, 1]))).state;
    const r = accepted(resolve(failed, ["gun"]));
    expect(r.state.privateState.deckOrderById.assets).toEqual(["gun"]);
    expect(r.state.assetDiscardIds).toEqual([]);
    expect(r.state.reserveAssetIds).toEqual([]);
  });
  it("rejects cross-pool Detained duplication before the Weapon leaves its holding", () => {
    const s = accepted(run(fixture(), content(), ctx([1, 1]))).state;
    s.privateState.tokenPoolById["condition:debt"] = ["condition_detained_01"];
    const before = json(s);
    expect(resolve(s, ["gun"]).ok).toBe(false);
    expect(json(s)).toEqual(before);
  });
  it("resumes the next affected seat once after a successful owner reroll", () => {
    const s = fixture(),
      c = content();
    c.assets = [...c.assets, { ...c.assets[0]!, id: "gun2" }];
    s.players[1]!.assetIds = ["gun2"];
    s.players[0]!.clues = 1;
    s.privateState.tokenPoolById["held_clues:host"] = [
      s.privateState.tokenPoolById.clues!.shift()!,
    ];
    const first = accepted(run(s, c, ctx([1, 1]))).state;
    const second = accepted(
      resolve(json(first), ["die-0"], c, ctx([6, 1, 1])),
    ).state;
    expect(second.privateState.arrests?.currentPlayerId).toBe("guest");
    expect(second.pendingDecision?.optionIds).toEqual(["gun2"]);
    const done = accepted(resolve(json(second), ["gun2"], c, ctx(), "guest"));
    expect(done.state.players[0]!.assetIds).toEqual(["gun"]);
    expect(done.state.players[1]!.assetIds).toEqual([]);
    expect(done.state.players[1]!.conditionIds).toHaveLength(1);
    expect(done.state.currentMythosCardId).toBeUndefined();
    expect(
      executeCommand(
        done.state,
        "guest",
        {
          type: "RESOLVE_DECISION",
          decisionId: second.pendingDecision!.id,
          selectedOptionIds: ["gun2"],
        },
        c,
        ctx(),
      ).ok,
    ).toBe(false);
  });
  it("rolls back state and RNG when a later affected seat has unsupported effects", () => {
    const s = fixture(),
      c = content();
    c.assets = [
      ...c.assets,
      { ...c.assets[0]!, id: "bad", nonCombatEncounterSupport: "unsupported" },
    ];
    s.players[1]!.assetIds = ["bad"];
    const random = ctx([5, 6]),
      before = json(s);
    expect(run(s, c, random).ok).toBe(false);
    expect(json(s)).toEqual(before);
    s.players[1]!.assetIds = [];
    expect(
      accepted(run(s, c, random)).state.currentMythosCardId,
    ).toBeUndefined();
  });
  it("rejects restored icon cursor and original physical weapon substitution before rerolls", () => {
    const s = fixture();
    s.players[0]!.clues = 1;
    s.privateState.tokenPoolById["held_clues:host"] = [
      s.privateState.tokenPoolById.clues!.shift()!,
    ];
    const rolled = accepted(run(s, content(), ctx([1, 1]))).state;
    const t = json(rolled);
    t.currentMythosIconIndex = 2;
    expect(resolve(t, []).ok).toBe(false);
    const u = json(rolled);
    u.players[0]!.assetIds = [];
    expect(resolve(u, []).ok).toBe(false);
  });
  it("rejects restored remaining-seat deletion and Lead substitution before effects", () => {
    const s = fixture(),
      c = content();
    c.assets = [...c.assets, { ...c.assets[0]!, id: "gun2" }];
    s.players[1]!.assetIds = ["gun2"];
    const open = accepted(run(s, c, ctx([1, 1]))).state;
    for (const change of ["queue", "lead"]) {
      const t = json(open);
      if (change === "queue") t.privateState.arrests!.remainingPlayerIds = [];
      else t.leadInvestigatorId = "guest";
      expect(resolve(t, ["gun"], c).ok).toBe(false);
    }
  });
});
