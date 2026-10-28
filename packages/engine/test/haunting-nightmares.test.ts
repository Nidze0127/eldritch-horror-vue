import { describe, expect, it } from "vitest";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import {
  createDeterministicEngineContext,
  createLobby,
  executeCommand,
  projectStateForPlayer,
  type CommandResult,
  type GameContent,
  type GameState,
} from "../src/index.js";

const ctx = () =>
  createDeterministicEngineContext({
    ids: Array.from({ length: 40 }, (_, i) => `id${i}`),
    shuffleIndexes: Array(40).fill(0),
    tokenIndexes: Array(40).fill(0),
  });
function fixture() {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, {
    phase: "mythos",
    ancientOneId: "azathoth",
    doom: 8,
    currentMythosCardId: "mythos_yellow_02",
    currentMythosIconIndex: 3,
    leadInvestigatorId: "host",
    activePlayerId: "host",
  });
  s.players.forEach((p) =>
    Object.assign(p, {
      investigatorId: "jim_culver",
      locationId: "arkham",
      health: 5,
      sanity: 5,
      assetIds: [],
      artifactIds: [],
      clues: 0,
      conditionIds: [],
    }),
  );
  s.players[0]!.assetIds = ["item", "bandages", "ally"];
  s.players[0]!.artifactIds = ["artifact_item"];
  s.privateState.deckOrderById.assets = ["deck"];
  s.privateState.deckOrderById.artifacts = ["artifact_deck"];
  const c: GameContent = {
    map: {
      routes: [],
      adjacentLocationIds: {},
      locationTypes: { arkham: "city" },
    },
    investigators: {
      jim_culver: {
        startingLocationId: "arkham",
        health: 5,
        sanity: 5,
        skills: { lore: 2, influence: 2, observation: 2, strength: 2, will: 2 },
        startingAssetIds: [],
        startingClues: 0,
      },
    },
    assets: [
      { id: "item", value: 1, traits: ["item"], engineEffects: [] },
      {
        id: "bandages",
        value: 1,
        traits: ["item"],
        nonCombatEncounterSupport: "health_prevention",
        engineEffects: [{ type: "discard_prevent_health_loss", amount: 2 }],
      },
      { id: "ally", value: 1, traits: ["ally"], engineEffects: [] },
      { id: "deck", value: 1, traits: ["item"], engineEffects: [] },
    ],
    artifacts: [
      { id: "artifact_item", traits: ["item"] },
      { id: "artifact_deck", traits: ["item"] },
    ],
    mythosCards: baseGameMythosCards,
    mysteryIdsByAncientOne: {},
    mysteryTargetsById: {},
  };
  s.players.forEach((p) => {
    p.assetIds = [];
    p.artifactIds = [];
  });
  s.players[0]!.clues = 1;
  s.privateState.tokenPoolById.clues = [];
  s.privateState.tokenPoolById.clue_discard = [];
  s.privateState.tokenPoolById["held_clues:host"] = ["clue1"];
  s.privateState.tokenPoolById["held_clues:guest"] = [];
  s.privateState.tokenPoolById["condition:paranoia"] = [
    "condition_paranoia_01",
    "condition_paranoia_02",
  ];
  c.clues = [{ id: "clue1", locationId: "arkham" }];
  c.conditions = ["01", "02"].map((n) => ({
    id: `condition_paranoia_${n}`,
    kind: "paranoia",
    trait: "madness" as const,
  }));
  return { s, c };
}
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
function ok(r: CommandResult) {
  if (!r.ok) throw new Error(r.error.code + ":" + r.error.message);
  return r.state;
}
const start = (s: GameState, c: GameContent) =>
  ok(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, ctx()));
const choose = (
  s: GameState,
  c: GameContent,
  ids: string[],
  owner = s.pendingDecision!.playerId,
) =>
  executeCommand(
    s,
    owner,
    {
      type: "RESOLVE_DECISION",
      decisionId: s.pendingDecision!.id,
      selectedOptionIds: ids,
    },
    c,
    ctx(),
  );

describe("Haunting Nightmares", () => {
  it("pays a physical Clue to avoid both effects then resolves the next seat", () => {
    const { s, c } = fixture();
    const n = ok(choose(start(s, c), c, ["pay-clue"]));
    expect(n.players.map((p) => p.sanity)).toEqual([5, 3]);
    expect(n.players.map((p) => p.conditionIds?.length)).toEqual([0, 1]);
    expect(n.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);
    expect(n.currentMythosCardId).toBeUndefined();
  });
  it("declines payment and gains private physical Madness for both seats", () => {
    const { s, c } = fixture();
    const n = ok(choose(json(start(s, c)), c, ["skip"]));
    expect(n.players.map((p) => p.sanity)).toEqual([3, 3]);
    expect(n.players.map((p) => p.conditionIds?.length)).toEqual([1, 1]);
    expect(JSON.stringify(projectStateForPlayer(n, "guest"))).not.toContain(
      "condition_paranoia_01",
    );
  });
  it("prevents Sanity loss with Whiskey but still gains Madness", () => {
    const { s, c } = fixture();
    s.players[0]!.assetIds = ["whiskey"];
    c.assets = [
      ...c.assets,
      {
        id: "whiskey",
        value: 1,
        traits: ["item"],
        nonCombatEncounterSupport: "sanity_prevention",
        engineEffects: [{ type: "discard_prevent_sanity_loss", amount: 2 }],
      },
    ];
    let n = ok(choose(start(s, c), c, ["skip"]));
    expect(n.pendingDecision?.continuation).toBe("mythos_damage_prevention");
    n = ok(choose(json(n), c, ["whiskey"]));
    expect(n.players[0]!.sanity).toBe(5);
    expect(n.players[0]!.conditionIds).toHaveLength(1);
  });
  it("rejects foreign payment and stale restored physical Clues atomically", () => {
    const { s, c } = fixture(),
      n = start(s, c);
    expect(choose(n, c, ["skip"], "guest")).toMatchObject({ ok: false });
    n.privateState.tokenPoolById["held_clues:host"] = [];
    const before = json(n);
    expect(choose(n, c, ["skip"])).toMatchObject({ ok: false });
    expect(n).toEqual(before);
  });
  it("rejects original card substitution on restored choice", () => {
    const { s, c } = fixture(),
      n = start(s, c);
    n.currentMythosCardId = "mythos_yellow_01";
    expect(choose(n, c, ["skip"])).toMatchObject({ ok: false });
  });
  it("preserves empty Madness supply without inventing a card", () => {
    const { s, c } = fixture();
    s.privateState.tokenPoolById["condition:paranoia"] = [];
    const n = ok(choose(start(s, c), c, ["skip"]));
    expect(n.players.map((p) => p.sanity)).toEqual([3, 3]);
    expect(n.players[0]!.conditionIds).toEqual([]);
  });
  it("rejects duplicated Madness supply before drawing", () => {
    const { s, c } = fixture();
    const n = start(s, c);
    n.privateState.tokenPoolById["condition:paranoia"] = [
      "condition_paranoia_01",
      "condition_paranoia_01",
    ];
    expect(choose(n, c, ["skip"])).toMatchObject({ ok: false });
  });
  it("uses Norman's once-round Sanity cost to avoid the Event", () => {
    const { s, c } = fixture();
    s.players[0]!.investigatorId = "norman_withers";
    s.privateState.investigatorAbilityUsageVersion = 1;
    s.privateState.investigatorAbilityUsage = {
      schemaVersion: 1,
      normanClueSubstitutions: [],
    };
    const pending = start(s, c);
    const result = choose(JSON.parse(JSON.stringify(pending)), c, ["pay-norman"]);
    expect(result.ok && result.events.filter((event) => event.type === "SANITY_SPENT_FOR_CLUE_PAYMENT")).toEqual([
      { type: "SANITY_SPENT_FOR_CLUE_PAYMENT", playerId: "host", amount: 1 },
    ]);
    const n = ok(result);
    expect(executeCommand(json(n), "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["pay-norman"] }, c, ctx()).ok).toBe(false);
    expect(n.players[0]!.sanity).toBe(4);
    expect(n.players[0]!.clues).toBe(1);
    expect(n.players[0]!.conditionIds).toEqual([]);
    expect(
      n.privateState.investigatorAbilityUsage?.normanClueSubstitutions,
    ).toHaveLength(1);
  });
  it("lethal loss pauses before next seat and does not draw Madness", () => {
    const { s, c } = fixture();
    s.players[0]!.sanity = 2;
    const n = ok(choose(start(s, c), c, ["skip"]));
    expect(n.pendingDefeat?.playerId).toBe("host");
    expect(n.privateState.tokenPoolById["condition:paranoia"]).toHaveLength(2);
    expect(n.players[1]!.sanity).toBe(5);
  });
  it("resumes after defeat once and processes the remaining investigator", () => {
    const { s, c } = fixture();
    s.players[0]!.sanity = 2;
    let n = ok(choose(start(s, c), c, ["skip"]));
    n = ok(
      executeCommand(
        json(n),
        "host",
        {
          type: "RESOLVE_DEFEAT",
          cityId: "arkham",
          cause: "sanity",
          leadPlayerId: "guest",
        },
        c,
        ctx(),
      ),
    );
    expect(n.players[1]!.sanity).toBe(3);
    expect(n.players[1]!.conditionIds).toHaveLength(1);
    expect(n.privateState.nightmares).toBeUndefined();
    expect(n.replacementWindow).toBe(true);
  });
  it("suppresses used or unaffordable Norman payment", () => {
    const { s, c } = fixture();
    s.players[0]!.investigatorId = "norman_withers";
    s.privateState.investigatorAbilityUsageVersion = 1;
    s.privateState.investigatorAbilityUsage = {
      schemaVersion: 1,
      normanClueSubstitutions: [
        {
          playerId: "host",
          investigatorId: "norman_withers",
          round: s.turnNumber,
        },
      ],
    };
    expect(start(s, c).pendingDecision?.optionIds).toEqual([
      "pay-clue",
      "skip",
    ]);
    s.privateState.investigatorAbilityUsage.normanClueSubstitutions = [];
    s.players[0]!.sanity = 1;
    expect(start(s, c).pendingDecision?.optionIds).toEqual([
      "pay-clue",
      "skip",
    ]);
  });
  it("binds even a prevention decline to the exact physical holder", () => {
    const { s, c } = fixture();
    s.players[1]!.assetIds = ["whiskey"];
    c.assets = [
      ...c.assets,
      {
        id: "whiskey",
        value: 1,
        traits: ["item"],
        nonCombatEncounterSupport: "sanity_prevention",
        engineEffects: [{ type: "discard_prevent_sanity_loss", amount: 2 }],
      },
    ];
    const n = ok(choose(start(s, c), c, ["skip"]));
    n.players[1]!.locationId = "london";
    expect(choose(n, c, ["skip"])).toMatchObject({ ok: false });
  });
  it("prevents only one point and never repeats a restored loss", () => {
    const { s, c } = fixture();
    s.players[0]!.assetIds = ["whiskey"];
    c.assets = [
      ...c.assets,
      {
        id: "whiskey",
        value: 1,
        traits: ["item"],
        nonCombatEncounterSupport: "sanity_prevention",
        engineEffects: [{ type: "discard_prevent_sanity_loss", amount: 2 }],
      },
    ];
    const n = ok(
      choose(json(ok(choose(start(s, c), c, ["skip"]))), c, [
        "whiskey:prevent-1",
      ]),
    );
    expect(n.players[0]!.sanity).toBe(4);
    expect(n.players[0]!.conditionIds).toHaveLength(1);
    expect(
      choose(
        {
          ...n,
          pendingDecision: {
            id: "old",
            playerId: "host",
            kind: "encounter_choice",
            visibility: "owner",
            optionIds: ["skip"],
            minSelections: 1,
            maxSelections: 1,
            prompt: "old",
            continuation: "mythos_nightmares",
          },
        },
        c,
        ["skip"],
      ),
    ).toMatchObject({ ok: false });
  });
  it("preserves conservative awakening rejection after prevention is declined", () => {
    const { s, c } = fixture();
    s.ancientOneId = "cthulhu";
    s.doom = 1;
    s.players[0]!.sanity = 2;
    expect(choose(start(s, c), c, ["skip"])).toMatchObject({
      ok: false,
      error: { code: "AWAKENING_UNSUPPORTED" },
    });
  });
  it("does not gain another copy of an already-held Madness kind", () => {
    const { s, c } = fixture();
    s.players[0]!.conditionIds = ["condition_paranoia_01"];
    s.privateState.tokenPoolById["condition:paranoia"] = [
      "condition_paranoia_02",
    ];
    const n = ok(choose(start(s, c), c, ["skip"]));
    expect(n.players[0]!.conditionIds).toEqual(["condition_paranoia_01"]);
    expect(n.players[1]!.conditionIds).toEqual(["condition_paranoia_02"]);
  });

  it("rolls back private state and deterministic draws if a later Madness draw fails", () => {
    const { s, c } = fixture(),
      n = start(s, c),
      before = json(n);
    const random = createDeterministicEngineContext({
      ids: ["x"],
      tokenIndexes: [0],
    });
    const result = executeCommand(
      n,
      "host",
      {
        type: "RESOLVE_DECISION",
        decisionId: n.pendingDecision!.id,
        selectedOptionIds: ["skip"],
      },
      c,
      random,
    );
    expect(result).toMatchObject({ ok: false });
    expect(n).toEqual(before);
    expect(random.drawToken(["a", "b"]).token).toBe("a");
  });
  it("Statue spends its physical Clue and round use to prevent loss, not Madness", () => {
    const { s, c } = fixture();
    s.players[0]!.artifactIds = ["artifact_grotesque_statue"];
    c.artifacts = [
      {
        id: "artifact_grotesque_statue",
        traits: ["item"],
        engineEffects: [
          { type: "on_gain_from_deck_clues", amount: 5 },
          { type: "once_round_spend_clue_prevent_sanity", clueCost: 1 },
        ],
      },
    ];
    let n = ok(choose(start(s, c), c, ["skip"]));
    expect(n.pendingDecision?.optionIds).toContain("artifact_grotesque_statue");
    n = ok(choose(json(n), c, ["artifact_grotesque_statue"]));
    expect(n.players[0]!.sanity).toBe(5);
    expect(n.players[0]!.clues).toBe(0);
    expect(n.players[0]!.conditionIds).toHaveLength(1);
    expect(n.privateState.usedStatueIds).toEqual(["artifact_grotesque_statue"]);
  });
  it("rejects a Madness copy duplicated into an unrelated Condition pool atomically", () => {
    const { s, c } = fixture(),
      n = start(s, c);
    n.privateState.tokenPoolById["condition:debt"] = ["condition_paranoia_01"];
    const before = json(n);
    expect(choose(n, c, ["skip"])).toMatchObject({
      ok: false,
      error: { code: "MYTHOS_CONTENT_MISSING" },
    });
    expect(n).toEqual(before);
  });
});
