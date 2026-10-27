import { describe, it, expect } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import {
  createLobby,
  createDeterministicEngineContext,
  executeCommand,
  projectPublicState,
  type GameState,
  type GameContent,
  type CommandResult,
} from "../src/index.js";

function content(): GameContent {
  return {
    map: {
      adjacentLocationIds: {},
      routes: [],
      locationTypes: { arkham: "city" },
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
    artifacts: structuredClone(baseGameArtifacts),
    mysteryIdsByAncientOne: {},
    mysteryTargetsById: {},
    clues: [1, 2, 3].map((n) => ({ id: `clue${n}`, locationId: "arkham" })),
    conditions: [
      { id: "condition_debt_01", kind: "debt" },
      { id: "condition_detained_01", kind: "detained" },
    ],
  };
}
function fixture(
  kind: "debt" | "detained" = "debt",
  owner = "guest",
): GameState {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, {
    phase: "action",
    activePlayerId: "host",
    leadInvestigatorId: "host",
    turnNumber: 1,
    actionsRemaining: 2,
  });
  s.players.forEach((p) =>
    Object.assign(p, {
      investigatorId: "jim_culver",
      locationId: "arkham",
      health: 7,
      sanity: 5,
      conditionIds: [],
      artifactIds: [],
    }),
  );
  s.players.find((p) => p.id === owner)!.conditionIds = [
    `condition_${kind}_01`,
  ];
  s.players[0]!.artifactIds = ["artifact_the_silver_key"];
  s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  s.privateState.deckOrderById.artifacts = baseGameArtifacts
    .filter((a) => a.id !== "artifact_the_silver_key")
    .map((a) => a.id);
  s.privateState.tokenPoolById = {
    clues: ["clue1", "clue2", "clue3"],
    "held_clues:host": [],
    "held_clues:guest": [],
    clue_discard: [],
    "condition:debt": kind === "debt" ? [] : ["condition_debt_01"],
    "condition:detained": kind === "detained" ? [] : ["condition_detained_01"],
  };
  return s;
}
const ctx = (dice = [1, 1]) =>
  createDeterministicEngineContext({
    dice,
    ids: ["test", "decision", "next", "last"],
  });
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
function accepted(r: CommandResult) {
  if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`);
  return r;
}
function begin(
  s = fixture(),
  c = content(),
  rng = ctx(),
  kind: "debt" | "detained" = "debt",
  owner = "guest",
) {
  return executeCommand(
    s,
    "host",
    {
      type: "USE_CONDITION_ACTION",
      conditionKind: kind,
      targetPlayerId: owner,
    },
    c,
    rng,
  );
}
function resolve(
  s: GameState,
  choice: string[] = [],
  c = content(),
  rng = ctx([6]),
  actor = "host",
) {
  return executeCommand(
    s,
    actor,
    {
      type: "RESOLVE_DECISION",
      decisionId: s.pendingDecision!.id,
      selectedOptionIds: choice,
    },
    c,
    rng,
  );
}

describe("Silver Key Condition action", () => {
  it("rejects invalid physical Clues before initial dice, with free or paid rerolls", () => {
    for (const paid of [false, true]) {
      for (const defect of ["missing", "duplicate", "held-count"]) {
        const s = fixture();
        if (paid) {
          s.players[0]!.clues = 1;
          s.privateState.tokenPoolById["held_clues:host"] = [
            s.privateState.tokenPoolById.clues!.shift()!,
          ];
        }
        if (defect === "missing") s.privateState.tokenPoolById.clues!.pop();
        if (defect === "duplicate")
          s.privateState.tokenPoolById.clues!.push(
            s.privateState.tokenPoolById.clues![0]!,
          );
        if (defect === "held-count") s.players[1]!.clues = 1;
        const before = json(s),
          rng = ctx([1, 1, 4]);
        expect(begin(s, content(), rng).ok).toBe(false);
        expect(s).toEqual(before);
        expect(rng.rollDie()).toBe(1);
      }
    }
  });
  it.each(["debt", "detained"] as const)(
    "pays for %s actor test, returns original owner copy and completes once after JSON",
    (kind) => {
      const owner = kind === "debt" ? "guest" : "host",
        c = content();
      const rolled = accepted(
        begin(fixture(kind, owner), c, ctx(), kind, owner),
      ).state;
      expect(rolled.pendingDecision!.optionIds).toContain(
        "silver-key-discount:0",
      );
      const done = accepted(
        resolve(json(rolled), ["silver-key-discount:0"], c),
      );
      expect(
        done.events.filter((e) => e.type === "ARTIFACT_CLUE_DISCOUNT_USED"),
      ).toHaveLength(1);
      expect(
        done.state.players.find((p) => p.id === owner)!.conditionIds,
      ).toEqual([]);
      expect(
        done.state.privateState.tokenPoolById[`condition:${kind}`],
      ).toEqual([`condition_${kind}_01`]);
      expect(done.state.privateState.tokenPoolById.clue_discard).toEqual([]);
      expect(done.state.privateState.silverKey!.discountUsedRound).toBe(1);
      expect(done.state.actionsRemaining).toBe(1);
      expect(done.state.usedConditionActionIds).toContain(
        `condition_action:${owner}:condition_${kind}`,
      );
      expect(done.state.activeTest).toBeUndefined();
      expect(done.state.pendingDecision).toBeUndefined();
      expect(
        executeCommand(
          done.state,
          "host",
          {
            type: "RESOLVE_DECISION",
            decisionId: rolled.pendingDecision!.id,
            selectedOptionIds: [],
          },
          c,
          ctx(),
        ).ok,
      ).toBe(false);
    },
  );
  it("keeps payment optional, paid physical Clues, actor authorization and private projection", () => {
    const s = fixture();
    s.players[0]!.clues = 1;
    s.privateState.tokenPoolById["held_clues:host"] = [
      s.privateState.tokenPoolById.clues!.shift()!,
    ];
    const rolled = accepted(begin(s)).state;
    expect(rolled.pendingDecision!.optionIds).toContain(
      "silver-key-discount:0",
    );
    expect(rolled.pendingDecision!.optionIds).toContain("die-0");
    expect(resolve(rolled, [], content(), ctx(), "guest").ok).toBe(false);
    expect(JSON.stringify(projectPublicState(rolled))).not.toMatch(
      /silverKeyCondition|silver-key-discount|condition_debt_01/,
    );
    const paid = accepted(
      resolve(rolled, ["die-0"], content(), ctx([1])),
    ).state;
    expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);
    expect(paid.privateState.silverKey!.discountUsedRound).toBeUndefined();
    const done = accepted(resolve(paid)).state;
    expect(done.players[1]!.conditionIds).toEqual(["condition_debt_01"]);
    expect(done.actionsRemaining).toBe(1);
  });
  it("binds owner, exact copy, all test and source data including decline before RNG", () => {
    const rolled = accepted(begin()).state;
    expect(rolled.activeTest).toBeDefined();
    for (const mutate of [
      (s: GameState) => {
        delete (s.privateState as unknown as Record<string, unknown>)
          .silverKeyCondition;
      },
      (s: GameState) => {
        s.activeTest!.sourceConditionId = "condition_detained_01";
      },
      (s: GameState) => {
        s.players[0]!.conditionIds = s.players[1]!.conditionIds;
        s.players[1]!.conditionIds = [];
      },
      (s: GameState) => {
        s.players[1]!.locationId = "london";
      },
      (s: GameState) => {
        s.actionsRemaining = 1;
      },
      (s: GameState) => {
        s.activeTest!.dice[0] = 6;
      },
      (s: GameState) => {
        s.privateState.silverKey!.discountUsedRound = 1;
      },
      (s: GameState) => {
        delete s.activeTest;
        delete (s.privateState as unknown as Record<string, unknown>)
          .silverKeyCondition;
      },
      (s: GameState) => {
        s.players[0]!.artifactIds = [];
        s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
      },
    ]) {
      const bad = json(rolled);
      mutate(bad);
      const before = json(bad),
        rng = ctx([4]);
      expect(resolve(bad, [], content(), rng).ok).toBe(false);
      expect(bad).toEqual(before);
      expect(rng.rollDie()).toBe(4);
    }
  });
  it("validates definition, unique physical source and original Trish pool before RNG", () => {
    for (const mode of ["definition", "duplicate", "trish"]) {
      const s = fixture(),
        c = content();
      if (mode === "definition")
        c.artifacts!.find((a) => a.id === "artifact_the_silver_key")!.traits = [
          "item",
        ];
      if (mode === "duplicate")
        s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
      if (mode === "trish") s.players[1]!.investigatorId = "trish_scarborough";
      const before = json(s),
        rng = ctx([4]);
      expect(begin(s, c, rng).ok).toBe(false);
      expect(s).toEqual(before);
      expect(rng.rollDie()).toBe(4);
    }
    const s = fixture(),
      c = content();
    c.investigators.jim_culver!.skills.influence = 1;
    s.players[1]!.investigatorId = "trish_scarborough";
    expect(
      accepted(begin(s, c, ctx([1]))).state.pendingDecision!.optionIds,
    ).toContain("silver-key-discount:0");
  });
  it("preserves source absence and rejects injected Key at a paid checkpoint", () => {
    const s = fixture();
    s.players[0]!.artifactIds = [];
    s.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
    s.players[0]!.clues = 1;
    s.privateState.tokenPoolById["held_clues:host"] = [
      s.privateState.tokenPoolById.clues!.shift()!,
    ];
    const rolled = accepted(begin(s)).state;
    expect(rolled.pendingDecision!.optionIds).not.toContain(
      "silver-key-discount:0",
    );
    const bad = json(rolled);
    bad.players[0]!.artifactIds = ["artifact_the_silver_key"];
    bad.privateState.deckOrderById.artifacts =
      bad.privateState.deckOrderById.artifacts!.filter(
        (id) => id !== "artifact_the_silver_key",
      );
    const rng = ctx([4]);
    expect(resolve(bad, [], content(), rng).ok).toBe(false);
    expect(rng.rollDie()).toBe(4);
    const done = accepted(resolve(json(rolled))).state;
    expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
  });
  it("honors Blessed/Cursed thresholds and retains Asset reroll alternatives", () => {
    for (const threshold of [4, 6]) {
      const c = content(),
        s = fixture(),
        id = threshold === 4 ? "condition_blessed_01" : "condition_cursed_01";
      c.conditions!.push({ id, kind: threshold === 4 ? "blessed" : "cursed" });
      s.players[0]!.conditionIds = [id];
      c.assets.push({
        id: "helper",
        name: "Helper",
        value: 1,
        engineEffects: [{ type: "test_reroll", skill: "influence" }],
      });
      s.players[0]!.assetIds = ["helper"];
      const rolled = accepted(begin(s, c)).state;
      expect(rolled.activeTest!.successThreshold).toBe(threshold);
      expect(rolled.pendingDecision!.optionIds).toContain(
        "asset-reroll:helper:0",
      );
      const used = accepted(
        resolve(json(rolled), ["silver-key-discount:0"], c, ctx([4])),
      ).state;
      expect(used.activeTest!.successes).toBe(threshold === 4 ? 1 : 0);
      expect(used.pendingDecision!.optionIds).not.toContain(
        "silver-key-discount:0",
      );
      const done = accepted(resolve(used, [], c)).state;
      expect(done.players[1]!.conditionIds).toEqual(
        threshold === 4 ? [] : ["condition_debt_01"],
      );
      expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
    }
  });
  it("rejects illegal local targets, repeated action and duplicate private Condition before RNG", () => {
    for (const mode of [
      "remote",
      "defeated",
      "used",
      "duplicate",
      "detained-actor",
    ]) {
      const s = fixture();
      if (mode === "remote") s.players[1]!.locationId = "london";
      if (mode === "defeated") s.players[1]!.defeated = true;
      if (mode === "used")
        s.usedConditionActionIds = ["condition_action:guest:condition_debt"];
      if (mode === "duplicate")
        s.privateState.tokenPoolById["condition:debt"] = ["condition_debt_01"];
      if (mode === "detained-actor") {
        s.players[0]!.conditionIds = ["condition_detained_01"];
        s.privateState.tokenPoolById["condition:detained"] = [];
      }
      const before = json(s),
        rng = ctx([4]);
      expect(begin(s, content(), rng).ok).toBe(false);
      expect(s).toEqual(before);
      expect(rng.rollDie()).toBe(4);
    }
  });
  it("keeps holder ownership, shared spent usage and failed completion", () => {
    const s = fixture();
    s.players[0]!.artifactIds = [];
    s.players[1]!.artifactIds = ["artifact_the_silver_key"];
    const noAura = accepted(begin(s)).state;
    expect(noAura.pendingDecision).toBeUndefined();
    expect(noAura.actionsRemaining).toBe(1);
    const spent = fixture();
    spent.privateState.silverKey!.discountUsedRound = 1;
    expect(accepted(begin(spent)).state.pendingDecision).toBeUndefined();
    const rolled = accepted(begin()).state;
    const failed = accepted(
      resolve(json(rolled), ["silver-key-discount:0"], content(), ctx([1])),
    ).state;
    expect(failed.players[1]!.conditionIds).toEqual(["condition_debt_01"]);
    expect(failed.actionsRemaining).toBe(1);
    expect(failed.privateState.silverKey!.discountUsedRound).toBe(1);
  });
});
