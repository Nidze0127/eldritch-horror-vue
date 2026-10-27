import { expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameMonsters } from "../../content/src/monsters.js";
import {
  executeCommand,
  resolveCombatEncounter,
  resolveLocationEncounter,
  gainNamedArtifact,
  type GameState,
  type GameContent,
  type CommandResult,
} from "../src/index.js";
import type { GameCommand } from "@eldritch/protocol";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";
const gun = "artifact_lightning_gun",
  sword = "artifact_sword_of_saint_jerome";
const empty = { kind: "effects", effects: [] };
const rules: GameContent = {
  ...spellContent,
  assets: [
    {
      id: "asset_bandages",
      name: "Bandages",
      value: 1,
      nonCombatEncounterSupport: "health_prevention",
      engineEffects: [{ type: "discard_prevent_health_loss", amount: 2 }],
    },
  ],
  artifacts: baseGameArtifacts,
  monsters: baseGameMonsters,
  locationEncounters: [
    {
      id: "encounter_general_01",
      deck: "general",
      sections: {
        city: {
          kind: "ambush",
          monsterId: "monster_deep_one",
          defeated: empty,
          notDefeated: empty,
        },
      },
    },
  ],
};
const rng = { ...spellContext, rollDie: () => 6 };
function fixture(): GameState {
  const s = spellState();
  s.players[0]!.artifactIds = [gun];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts
    .filter((c) => c.id !== gun)
    .map((c) => c.id);
  s.privateState.tokenPoolById.monsters = ["monster_star_spawn"];
  s.privateState.deckOrderById["encounter:general"] = ["encounter_general_01"];
  return s;
}
function ok(r: CommandResult) {
  if (!r.ok) throw new Error(r.error.code + ": " + r.error.message);
  return r.state;
}
const action = { type: "USE_ARTIFACT_ACTION", artifactId: gun } as GameCommand;
function use(s = fixture(), c = rules, context = rng) {
  return executeCommand(s, "host", action, c, context);
}
function target(s: GameState, id = "monster_deep_one", damage = 0) {
  s.monsters = [{ id: "target", monsterId: id, locationId: "arkham", damage }];
  s.monsterLocationIds = ["arkham"];
}
function choose(
  s: GameState,
  choice = "skip",
  owner = "host",
  c = rules,
  context = rng,
) {
  return executeCommand(
    s,
    owner,
    {
      type: "RESOLVE_DECISION",
      decisionId: s.pendingDecision!.id,
      selectedOptionIds: [choice],
    },
    c,
    context,
  );
}
it("defines the exact complete printed descriptor", () =>
  expect(baseGameArtifacts.find((c) => c.id === gun)?.engineEffects).toEqual([
    { type: "combat_bonus_and_space_damage", strength: 6, healthLoss: 1 },
  ]));
it("loses ordinary Health and one action even without targets, never rolls a test", () => {
  let rolls = 0;
  const s = ok(
    use(fixture(), rules, {
      ...rng,
      rollDie: () => {
        rolls++;
        return 6;
      },
    }),
  );
  expect(s.players[0]!.health).toBe(4);
  expect(s.actionsRemaining).toBe(1);
  expect(s.usedArtifactActionIds).toEqual([gun]);
  expect(s.activeTest).toBeUndefined();
  expect(rolls).toBe(0);
  expect(use(s).ok).toBe(false);
});
it("damages every local target once and returns only defeated physical tokens", () => {
  const s = fixture();
  target(s, "monster_deep_one", 1);
  s.monsters!.push(
    {
      id: "other",
      monsterId: "monster_star_spawn",
      locationId: "arkham",
      damage: 1,
    },
    {
      id: "remote",
      monsterId: "monster_mummy",
      locationId: "london",
      damage: 0,
    },
  );
  s.privateState.tokenPoolById.monsters = [];
  const a = ok(use(s));
  expect(a.monsters).toEqual([
    {
      id: "other",
      monsterId: "monster_star_spawn",
      locationId: "arkham",
      damage: 2,
    },
    {
      id: "remote",
      monsterId: "monster_mummy",
      locationId: "london",
      damage: 0,
    },
  ]);
  expect(a.privateState.tokenPoolById.monsters).toEqual(["monster_deep_one"]);
});
it.each([false, true])(
  "finishes all targets before lethal holder defeat, game end=%s",
  (end) => {
    const s = fixture();
    target(s, "monster_deep_one", 1);
    s.players[0]!.health = 1;
    if (end) s.doom = 1;
    const a = ok(use(s));
    expect(a.monsters).toEqual([]);
    expect(a.players[0]!.defeated).toBe(true);
    expect(a.pendingDefeat?.playerId).toBe("host");
    expect(a.usedArtifactActionIds).toEqual([gun]);
    expect(a.activePlayerId).toBe("host");
    expect(a.actionsRemaining).toBe(1);
    expect(a.gameResult).toBe(end ? "investigators_lose" : undefined);
  },
);
it.each(["monster_wraith", "monster_cultist", "epic_monster_shub_niggurath"])(
  "rejects whole action for unsupported target %s",
  (id) => {
    const s = fixture();
    target(s, id);
    const before = structuredClone(s);
    expect(use(s).ok).toBe(false);
    expect(s).toEqual(before);
  },
);
it("resumes a colleague's private Bandages choice exactly once after JSON", () => {
  const s = fixture();
  target(s, "monster_deep_one", 1);
  s.players[0]!.health = 1;
  s.players[1]!.locationId = "arkham";
  s.players[1]!.assetIds = ["asset_bandages"];
  const paused = ok(use(s));
  expect(paused.pendingDecision?.playerId).toBe("guest");
  expect(paused.pendingDecision?.visibility).toBe("owner");
  expect(paused.players[0]!.health).toBe(1);
  expect(choose(paused, "asset_bandages", "host").ok).toBe(false);
  const a = ok(
    choose(JSON.parse(JSON.stringify(paused)), "asset_bandages", "guest"),
  );
  expect(a.players[0]!.health).toBe(1);
  expect(a.monsters).toEqual([]);
  expect(a.assetDiscardIds).toContain("asset_bandages");
  expect(a.actionsRemaining).toBe(1);
  expect(
    executeCommand(
      a,
      "guest",
      {
        type: "RESOLVE_DECISION",
        decisionId: paused.pendingDecision!.id,
        selectedOptionIds: ["asset_bandages"],
      },
      rules,
      rng,
    ).ok,
  ).toBe(false);
});
it("declining prevention permits lethal loss without cancelling Monster damage", () => {
  const s = fixture();
  target(s, "monster_deep_one", 1);
  s.players[0]!.health = 1;
  s.players[0]!.assetIds = ["asset_bandages"];
  const a = ok(choose(ok(use(s))));
  expect(a.monsters).toEqual([]);
  expect(a.players[0]!.defeated).toBe(true);
  expect(a.players[0]!.assetIds).toContain("asset_bandages");
});
it("rolls back holder loss, action use and every return on malformed shuffle", () => {
  const s = fixture();
  target(s, "monster_deep_one", 1);
  const before = structuredClone(s);
  expect(use(s, rules, { ...rng, shuffle: () => [] }).ok).toBe(false);
  expect(s).toEqual(before);
});
it.each(["board", "ambush"])(
  "adds only +6 Strength in %s and preserves independent Sword effects",
  (path) => {
    const s = fixture();
    s.phase = "encounter";
    s.players[0]!.artifactIds!.push(sword);
    s.players[0]!.sanity = 4;
    s.privateState.deckOrderById.artifacts =
      s.privateState.deckOrderById.artifacts!.filter((id) => id !== sword);
    let calls = 0;
    const context = {
      ...rng,
      rollDie: () => {
        calls++;
        return 6;
      },
    };
    if (path === "board") target(s);
    const r =
      path === "board"
        ? resolveCombatEncounter(s, "host", "target", rules, context)
        : resolveLocationEncounter(s, "host", "general", rules, context);
    const a = ok(r);
    expect(calls).toBe(13);
    expect(a.players[0]!.sanity).toBe(5);
  },
);
it("can acquire the named physical Gun without on-gain damage", () => {
  const s = fixture();
  s.players[0]!.artifactIds = [];
  s.privateState.deckOrderById.artifacts!.push(gun);
  const a = ok(gainNamedArtifact(s, "host", gun, rules, rng));
  expect(a.players[0]!.artifactIds).toEqual([gun]);
  expect(a.players[0]!.health).toBe(5);
});

it.each(["holder", "deck", "discard", "companion", "defeated"])(
  "rejects duplicate Gun physical identity in %s before RNG",
  (zone) => {
    const s = fixture();
    if (zone === "holder") s.players[0]!.artifactIds!.push(gun);
    if (zone === "deck") s.privateState.deckOrderById.artifacts!.push(gun);
    if (zone === "discard") s.artifactDiscardIds = [gun];
    if (zone === "companion") s.players[1]!.artifactIds = [gun];
    if (zone === "defeated")
      s.defeatedInvestigators = [
        {
          investigatorId: "lily_chen",
          locationId: "arkham",
          cause: "health",
          assetIds: [],
          artifactIds: [gun],
          clues: 0,
          travelTickets: [],
        },
      ];
    const before = structuredClone(s);
    let calls = 0;
    expect(
      use(s, rules, {
        ...rng,
        shuffle: (items) => {
          calls++;
          return [...items];
        },
        rollDie: () => {
          calls++;
          return 6;
        },
      }).ok,
    ).toBe(false);
    expect(calls).toBe(0);
    expect(s).toEqual(before);
  },
);
it.each(["missing", "duplicate", "extra", "strength", "loss"])(
  "rejects malformed Gun descriptor %s",
  (variant) => {
    const s = fixture(),
      c = structuredClone(rules),
      card = c.artifacts!.find((c) => c.id === gun)!;
    if (variant === "missing") card.engineEffects = [];
    if (variant === "duplicate") c.artifacts = [...c.artifacts!, card];
    if (variant === "extra")
      Object.assign(card.engineEffects![0]!, { extra: 1 });
    if (variant === "strength")
      Object.assign(card.engineEffects![0]!, { strength: 5 });
    if (variant === "loss")
      Object.assign(card.engineEffects![0]!, { healthLoss: 0 });
    expect(use(s, c).ok).toBe(false);
    s.phase = "encounter";
    target(s);
    expect(resolveCombatEncounter(s, "host", "target", c, rng).ok).toBe(false);
  },
);
it.each([
  "phase",
  "owner",
  "delayed",
  "detained",
  "dead",
  "eliminated",
  "actions",
  "test",
  "trade",
  "used",
])("rejects unavailable action %s", (variant) => {
  const s = fixture(),
    c = structuredClone(rules);
  if (variant === "phase") s.phase = "encounter";
  if (variant === "owner") s.activePlayerId = "guest";
  if (variant === "delayed") s.players[0]!.delayed = true;
  if (variant === "detained") {
    s.players[0]!.conditionIds = ["detained"];
    c.conditions = [{ id: "detained", kind: "detained" }];
  }
  if (variant === "dead") s.players[0]!.defeated = true;
  if (variant === "eliminated") s.players[0]!.eliminated = true;
  if (variant === "actions") s.actionsRemaining = 0;
  if (variant === "test")
    s.activeTest = {
      id: "test",
      dice: [],
      usedAssetIds: [],
    } as GameState["activeTest"];
  if (variant === "trade")
    s.tradeOffer = { id: "trade" } as GameState["tradeOffer"];
  if (variant === "used") s.usedArtifactActionIds = [gun];
  expect(use(s, c).ok).toBe(false);
});
it.each([
  "target",
  "target-added",
  "target-removed",
  "source",
  "source-definition",
  "source-duplicate",
  "loss",
  "actor",
  "actions",
  "offer",
  "decision",
  "missing",
  "missing-decision",
])(
  "rejects restored action tamper %s before RNG or consuming prevention",
  (variant) => {
    const s = fixture();
    target(s);
    s.players[0]!.assetIds = ["asset_bandages"];
    const a = JSON.parse(JSON.stringify(ok(use(s)))) as GameState;
    const c = structuredClone(rules),
      decision = a.pendingDecision!;
    if (variant === "target") a.monsters![0]!.damage++;
    if (variant === "target-added")
      a.monsters!.push({
        id: "new",
        monsterId: "monster_deep_one",
        locationId: "arkham",
        damage: 0,
      });
    if (variant === "target-removed") a.monsters = [];
    if (variant === "source") {
      a.players[0]!.artifactIds = [];
      a.artifactDiscardIds = [gun];
    }
    if (variant === "source-definition")
      c.artifacts!.find((c) => c.id === gun)!.engineEffects = [];
    if (variant === "source-duplicate") a.artifactDiscardIds = [gun];
    if (variant === "loss") a.privateState.lightningAction!.loss.healthLoss = 0;
    if (variant === "actor") a.players[0]!.health = 1;
    if (variant === "actions") a.actionsRemaining++;
    if (variant === "offer") a.players[0]!.assetIds = [];
    if (variant === "decision") a.pendingDecision!.optionIds = ["skip"];
    if (variant === "missing") a.privateState.lightningAction = undefined;
    if (variant === "missing-decision") a.pendingDecision = undefined;
    let calls = 0;
    const before = structuredClone(a);
    const r = executeCommand(
      a,
      "host",
      {
        type: "RESOLVE_DECISION",
        decisionId: decision.id,
        selectedOptionIds: ["skip"],
      },
      c,
      {
        ...rng,
        rollDie: () => {
          calls++;
          return 6;
        },
        shuffle: (items) => {
          calls++;
          return [...items];
        },
      },
    );
    expect(r.ok).toBe(false);
    expect(calls).toBe(0);
    expect(a).toEqual(before);
  },
);
it.each(["board", "ambush"])(
  "rejects restored combat Gun removal in %s before reroll/prevention",
  (path) => {
    const s = fixture();
    s.phase = "encounter";
    s.players[0]!.assetIds = path === "board" ? ["asset_bandages"] : [];
    s.players[0]!.clues = 1;
    if (path === "board") target(s);
    const a = ok(
      path === "board"
        ? resolveCombatEncounter(s, "host", "target", rules, {
            ...rng,
            rollDie: () => 1,
          })
        : resolveLocationEncounter(s, "host", "general", rules, rng),
    );
    a.players[0]!.artifactIds = [];
    a.artifactDiscardIds = [gun];
    const decision = a.pendingDecision!;
    expect(decision).toBeDefined();
    let calls = 0;
    const r = executeCommand(
      JSON.parse(JSON.stringify(a)),
      "host",
      {
        type: "RESOLVE_DECISION",
        decisionId: decision.id,
        selectedOptionIds: path === "board" ? ["skip"] : [],
      },
      rules,
      {
        ...rng,
        rollDie: () => {
          calls++;
          return 6;
        },
      },
    );
    expect(r.ok).toBe(false);
    expect(calls).toBe(0);
  },
);
it("ordinary Strength tests get no Gun bonus", () => {
  const s = fixture();
  s.phase = "encounter";
  const c = structuredClone(rules);
  c.locationEncounters![0]!.sections.city = {
    kind: "test",
    skill: "strength",
    modifier: 0,
    pass: empty,
    fail: empty,
  };
  let calls = 0;
  ok(
    resolveLocationEncounter(s, "host", "general", c, {
      ...rng,
      rollDie: () => {
        calls++;
        return 6;
      },
    }),
  );
  expect(calls).toBe(2);
});
it.each(["normal", "set-aside", "epic"])(
  "returns defeated %s to the correct physical zone",
  (kind) => {
    const s = fixture();
    target(
      s,
      kind === "epic" ? "epic_monster_nug" : "monster_deep_one",
      kind === "epic" ? 3 : 1,
    );
    if (kind === "set-aside") s.monsters![0]!.setAside = true;
    const a = ok(use(s));
    expect(a.monsters).toEqual([]);
    expect(a.privateState.tokenPoolById.monsters).toEqual(
      kind === "normal"
        ? ["monster_star_spawn", "monster_deep_one"]
        : ["monster_star_spawn"],
    );
    expect(a.privateState.tokenPoolById["set_aside:monster_deep_one"]).toEqual(
      kind === "set-aside" ? ["monster_deep_one"] : undefined,
    );
  },
);
it("Epic player scaling includes defeated seats before and after lethal holder loss", () => {
  const s = fixture();
  target(s, "epic_monster_nug", 2);
  s.players[1]!.defeated = true;
  s.players[0]!.health = 1;
  const a = ok(use(s));
  expect(a.monsters?.[0]?.damage).toBe(3);
  expect(a.players[0]!.defeated).toBe(true);
});
it("action defeats never trigger held Sword recovery", () => {
  const s = fixture();
  target(s, "monster_deep_one", 1);
  s.players[0]!.artifactIds!.push(sword);
  s.privateState.deckOrderById.artifacts =
    s.privateState.deckOrderById.artifacts!.filter((id) => id !== sword);
  s.players[0]!.sanity = 4;
  expect(ok(use(s)).players[0]!.sanity).toBe(4);
});
it("last action survivor advances once while defeated actor waits for defeat handoff", () => {
  const s = fixture();
  s.actionsRemaining = 1;
  const a = ok(use(s));
  expect(a.activePlayerId).toBe("guest");
  const lethal = fixture();
  lethal.actionsRemaining = 1;
  lethal.players[0]!.health = 1;
  const b = ok(use(lethal));
  expect(b.activePlayerId).toBe("host");
  const c = ok(
    executeCommand(
      b,
      "host",
      {
        type: "RESOLVE_DEFEAT",
        cityId: "arkham",
        cause: "health",
        leadPlayerId: "guest",
      },
      rules,
      rng,
    ),
  );
  expect(c.activePlayerId).toBe("guest");
});

import { baseGameAssets } from "../../content/src/assets.js";
import { validateSpellTestApplicability } from "../src/spell-test-assets.js";
it.each([false, true])(
  "Puzzle Box gains Gun without on-gain damage, recycled=%s",
  (recycle) => {
    const s = fixture(),
      c = { ...rules, assets: baseGameAssets };
    s.players[0]!.artifactIds = [];
    s.players[0]!.assetIds = ["asset_puzzle_box"];
    s.privateState.deckOrderById.artifacts = [
      gun,
      ...s.privateState.deckOrderById.artifacts!,
    ];
    if (recycle) {
      s.artifactDiscardIds = [gun];
      s.players[1]!.artifactIds = s.privateState.deckOrderById.artifacts.filter(
        (id) => id !== gun,
      );
      s.privateState.deckOrderById.artifacts = [];
    }
  s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  Object.assign(s.privateState.tokenPoolById, { clues: [], clue_discard: [], "held_clues:host": [], "held_clues:guest": [] });
  c.clues = [];
    const paused = ok(executeCommand(s, "host", { type: "REST" }, c, rng));
    const a = ok(choose(paused, "asset_puzzle_box:attempt", "host", c));
    expect(a.players[0]!.artifactIds).toEqual([gun]);
    expect(a.players[0]!.health).toBe(5);
  },
);
it("keeps independent Spell applicability closed", () =>
  expect(
    validateSpellTestApplicability(fixture(), "host", rules),
  ).toBeDefined());
it("retains physical component usage after ownership transfer and resets next round", () => {
  const accepted = ok(use());
  accepted.players[0]!.artifactIds = [];
  accepted.players[1]!.artifactIds = [gun];
  accepted.activePlayerId = "guest";
  accepted.actionsRemaining = 2;
  expect(executeCommand(accepted, "guest", action, rules, rng).ok).toBe(false);
  accepted.phase = "mythos";
  accepted.replacementWindow = true;
  accepted.activePlayerId = "host";
  const next = ok(
    executeCommand(accepted, "host", { type: "BEGIN_NEXT_ROUND" }, rules, rng),
  );
  expect(next.usedArtifactActionIds).toEqual([]);
});
it("rejects a counterfeit physical target already present in the cup before effects", () => {
  const s = fixture();
  target(s);
  s.privateState.tokenPoolById.monsters!.push("monster_deep_one");
  const before = structuredClone(s);
  expect(use(s).ok).toBe(false);
  expect(s).toEqual(before);
});
