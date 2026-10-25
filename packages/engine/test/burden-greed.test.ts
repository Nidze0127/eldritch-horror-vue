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
  });
function fixture() {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, {
    phase: "mythos",
    ancientOneId: "azathoth",
    doom: 8,
    currentMythosCardId: "mythos_yellow_01",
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

describe("Burden of Greed", () => {
  it.each([
    [[], 2],
    [["item"], 3],
    [["item", "artifact_item"], 4],
    [["item", "artifact_item", "bandages"], 5],
  ] as [string[], number][])(
    "discards %j and loses only for remaining Items",
    (ids, health) => {
      const { s, c } = fixture(),
        original = json(s);
      let n = start(s, c);
      expect(n.pendingDecision?.optionIds).toEqual([
        "item",
        "bandages",
        "artifact_item",
      ]);
      n = ok(choose(json(n), c, ids));
      if (n.pendingDecision?.continuation === "mythos_damage_prevention")
        n = ok(choose(json(n), c, ["skip"]));
      expect(n.players[0]!.health).toBe(health);
      expect(n.players[0]!.assetIds).toContain("ally");
      expect(n.currentMythosCardId).toBeUndefined();
      expect(n.replacementWindow).toBe(true);
      expect(n.assetDiscardIds).toEqual(
        ids.filter((id) => id !== "artifact_item"),
      );
      expect(n.artifactDiscardIds ?? []).toEqual(
        ids.includes("artifact_item") ? ["artifact_item"] : [],
      );
      expect(s).toEqual(original);
    },
  );
  it("fixes loss before Bandages prevention and keeps the checkpoint private", () => {
    const { s, c } = fixture();
    const n = ok(choose(start(s, c), c, []));
    expect(n.players[0]!.health).toBe(5);
    expect(n.pendingDecision?.continuation).toBe("mythos_damage_prevention");
    expect(projectStateForPlayer(n, "guest")).not.toHaveProperty(
      "privateState",
    );
    const done = ok(choose(json(n), c, ["bandages"]));
    expect(done.players[0]!.health).toBe(4);
    expect(done.players[0]!.assetIds).toEqual(["item", "ally"]);
  });
  it("rejects foreign and stale selections", () => {
    const { s, c } = fixture(),
      n = start(s, c);
    expect(choose(n, c, [], "guest")).toMatchObject({
      ok: false,
      error: { code: "NOT_DECISION_OWNER" },
    });
    expect(choose(n, c, ["ally"])).toMatchObject({ ok: false });
    const done = ok(choose(n, c, ["item", "bandages", "artifact_item"]));
    expect(
      choose({ ...done, pendingDecision: n.pendingDecision }, c, []),
    ).toMatchObject({ ok: false });
  });
  it.each(["duplicate", "moved", "missing", "cursor"])(
    "rejects restored %s binding even when keeping all Items",
    (mode) => {
      const { s, c } = fixture(),
        n = json(start(s, c));
      if (mode === "duplicate") n.players[1]!.assetIds.push("item");
      if (mode === "moved") {
        n.players[0]!.assetIds.splice(0, 1);
        n.players[1]!.assetIds.push("item");
      }
      if (mode === "missing")
        c.assets = c.assets.filter((a) => a.id !== "item");
      if (mode === "cursor") n.currentMythosIconIndex = 2;
      const before = json(n);
      expect(choose(n, c, [])).toMatchObject({ ok: false });
      expect(n).toEqual(before);
    },
  );
  it("recycles both empty decks without refilling Reserve", () => {
    const { s, c } = fixture();
    const first = start(s, c);
    first.assetDiscardIds = ["deck"];
    first.privateState.deckOrderById.assets = [];
    first.artifactDiscardIds = ["artifact_deck"];
    first.privateState.deckOrderById.artifacts = [];
    const n = ok(choose(first, c, ["item", "bandages", "artifact_item"]));
    expect(n.assetDiscardIds).toEqual([]);
    expect(n.artifactDiscardIds).toEqual([]);
    expect(n.privateState.deckOrderById.assets?.sort()).toEqual([
      "bandages",
      "deck",
      "item",
    ]);
    expect(n.reserveAssetIds).toEqual([]);
  });
  it("resumes remaining investigator after lethal loss without repeating it", () => {
    const { s, c } = fixture();
    s.players[0]!.health = 1;
    s.players[1]!.assetIds = s.players[0]!.assetIds.splice(1, 1);
    s.players[1]!.locationId = "london";
    let n = ok(choose(start(s, c), c, []));
    expect(n.pendingDefeat?.playerId).toBe("host");
    n = ok(
      executeCommand(
        json(n),
        "host",
        {
          type: "RESOLVE_DEFEAT",
          cityId: "arkham",
          cause: "health",
          leadPlayerId: "guest",
        },
        c,
        ctx(),
      ),
    );
    expect(n.pendingDecision?.playerId).toBe("guest");
    n = ok(choose(json(n), c, ["bandages"]));
    expect(n.players[1]!.health).toBe(5);
    expect(n.currentMythosCardId).toBeUndefined();
  });
  it("finishes with no Items and skips defeated seats", () => {
    const { s, c } = fixture();
    s.players[0]!.assetIds = [];
    s.players[0]!.artifactIds = [];
    s.players[1]!.defeated = true;
    const n = start(s, c);
    expect(n.currentMythosCardId).toBeUndefined();
    expect(n.pendingDecision).toBeUndefined();
    expect(n.players[0]!.health).toBe(5);
  });
  it("rolls back a failed mixed discard shuffle", () => {
    const { s, c } = fixture(),
      n = start(s, c);
    n.privateState.deckOrderById.assets = [];
    n.assetDiscardIds = ["deck"];
    const before = json(n);
    expect(
      executeCommand(
        n,
        "host",
        {
          type: "RESOLVE_DECISION",
          decisionId: n.pendingDecision!.id,
          selectedOptionIds: ["item", "bandages", "artifact_item"],
        },
        c,
        { ...ctx(), shuffle: () => [] },
      ),
    ).toMatchObject({ ok: false });
    expect(n).toEqual(before);
  });
  it("offers one point prevention against the fixed three point loss", () => {
    const { s, c } = fixture();
    let n = ok(choose(start(s, c), c, []));
    n = ok(choose(json(n), c, ["bandages:prevent-1"]));
    expect(n.players[0]!.health).toBe(3);
    expect(n.currentMythosCardId).toBeUndefined();
  });
  it("retains physical Artifact round use when discarded", () => {
    const { s, c } = fixture();
    s.usedArtifactActionIds = ["artifact_item"];
    s.privateState.usedStatueIds = ["artifact_item"];
    const n = ok(choose(start(s, c), c, ["item", "bandages", "artifact_item"]));
    expect(n.usedArtifactActionIds).toEqual(["artifact_item"]);
    expect(n.privateState.usedStatueIds).toEqual(["artifact_item"]);
  });
  it("rejects a moved prevention source even on decline", () => {
    const { s, c } = fixture(),
      n = ok(choose(start(s, c), c, []));
    n.players[1]!.assetIds.push(n.players[0]!.assetIds.splice(1, 1)[0]!);
    n.players[1]!.locationId = "london";
    const before = json(n);
    expect(choose(n, c, ["skip"])).toMatchObject({ ok: false });
    expect(n).toEqual(before);
  });
  it("runs in Lead-first order and does not count Allies", () => {
    const { s, c } = fixture();
    s.leadInvestigatorId = s.activePlayerId = "guest";
    s.players[1]!.assetIds = s.players[0]!.assetIds.splice(0, 2);
    s.players[0]!.artifactIds = [];
    let n = ok(
      executeCommand(s, "guest", { type: "ADVANCE_MYTHOS" }, c, ctx()),
    );
    expect(n.pendingDecision?.playerId).toBe("guest");
    n = ok(choose(n, c, ["item", "bandages"]));
    expect(n.currentMythosCardId).toBeUndefined();
    expect(n.players.map((p) => p.health)).toEqual([5, 5]);
  });
  it("permits prevention before the conservative awakening boundary", () => {
    const { s, c } = fixture();
    s.ancientOneId = "cthulhu";
    s.doom = 1;
    s.players[0]!.health = 2;
    const n = ok(choose(start(s, c), c, []));
    expect(choose(n, c, ["skip"])).toMatchObject({
      ok: false,
      error: { code: "AWAKENING_UNSUPPORTED" },
    });
    expect(ok(choose(n, c, ["bandages"])).players[0]!.health).toBe(1);
  });
});
