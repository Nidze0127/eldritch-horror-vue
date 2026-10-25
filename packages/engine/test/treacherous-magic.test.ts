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

import { baseGameSpells } from "../../content/src/spells.js";
import { createSpellInventory, validateSpellInventory } from "../src/spells.js";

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
    currentMythosCardId: "mythos_yellow_03",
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
  c.spells = baseGameSpells;
  s.privateState.spells = createSpellInventory(
    baseGameSpells,
    ["host", "guest"],
    ctx(),
  );
  const held = ["spell_mists_of_releh_01", "spell_feed_the_mind_01"];
  s.privateState.spells.deck = s.privateState.spells.deck.filter(
    (id) => !held.includes(id),
  );
  s.privateState.spells.heldByPlayer.host = held;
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

describe("Treacherous Magic", () => {
  it("resumes an affected second seat after defeat without replaying the first loss", () => {
    const { s, c } = fixture();
    s.players[0]!.sanity = 1;
    const inv = s.privateState.spells!;
    inv.heldByPlayer.guest = ["spell_clairvoyance_01"];
    inv.deck = inv.deck.filter((id) => id !== "spell_clairvoyance_01");
    let n = ok(choose(start(s, c), c, []));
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
    expect(n.pendingDecision!.playerId).toBe("guest");
    expect(n.players[1]!.sanity).toBe(5);
    n = ok(choose(json(n), c, []));
    expect(n.players.map((p) => p.sanity)).toEqual([0, 4]);
    expect(n.players.map((p) => p.conditionIds?.length)).toEqual([0, 1]);
    expect(n.currentMythosCardId).toBeUndefined();
    expect(
      executeCommand(n, "guest", { type: "ADVANCE_MYTHOS" }, c, ctx()),
    ).toMatchObject({ ok: false });
  });

  it("rolls back consumed shuffle input when the post-loss Madness draw fails", () => {
    const { s, c } = fixture();
    const n = start(s, c),
      before = json(n);
    const random = createDeterministicEngineContext({
      shuffleIndexes: Array(18).fill(0),
    });
    const r = executeCommand(
      n,
      "host",
      {
        type: "RESOLVE_DECISION",
        decisionId: n.pendingDecision!.id,
        selectedOptionIds: ["spell_feed_the_mind"],
      },
      c,
      random,
    );
    expect(r).toMatchObject({ ok: false });
    expect(n).toEqual(before);
    expect(random.shuffle(["a", "b"])).toEqual(["b", "a"]);
  });
  it("rejects restored card substitution and preserves awakening boundary", () => {
    const { s, c } = fixture();
    const n = start(s, c);
    n.currentMythosCardId = "mythos_yellow_02";
    expect(choose(n, c, [])).toMatchObject({ ok: false });
    s.ancientOneId = "cthulhu";
    s.doom = 1;
    s.players[0]!.sanity = 1;
    expect(choose(start(s, c), c, [])).toMatchObject({
      ok: false,
      error: { code: "AWAKENING_UNSUPPORTED" },
    });
  });

  it("rejects a substituted retained Spell during restored prevention", () => {
    const { s, c } = fixture();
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
    s.players[1]!.assetIds = ["whiskey"];
    const n = json(ok(choose(start(s, c), c, [])));
    const inv = n.privateState.spells!;
    inv.heldByPlayer.host![0] = "spell_mists_of_releh_02";
    inv.deck[inv.deck.indexOf("spell_mists_of_releh_02")] =
      "spell_mists_of_releh_01";
    expect(choose(n, c, ["skip"])).toMatchObject({ ok: false });
  });

  it("discards all chosen physical Spells, shuffles them and loses nothing", () => {
    const { s, c } = fixture();
    const n = ok(
      choose(start(s, c), c, ["spell_mists_of_releh", "spell_feed_the_mind"]),
    );
    expect(n.players.map((p) => p.sanity)).toEqual([5, 5]);
    expect(n.players[0]!.conditionIds).toHaveLength(0);
    expect(n.privateState.spells!.heldByPlayer.host).toEqual([]);
    expect(validateSpellInventory(n, c.spells!)).toBeUndefined();
    expect(n.currentMythosCardId).toBeUndefined();
  });
  it("retains both, loses two and gains Madness; zero-Spells guest gains none", () => {
    const { s, c } = fixture();
    const n = ok(choose(json(start(s, c)), c, []));
    expect(n.players.map((p) => p.sanity)).toEqual([3, 5]);
    expect(n.players.map((p) => p.conditionIds?.length)).toEqual([1, 0]);
  });
  it("offers public fronts only and rejects non-owner or physical-copy input", () => {
    const { s, c } = fixture();
    const n = start(s, c);
    expect(n.pendingDecision!.optionIds).toEqual([
      "spell_mists_of_releh",
      "spell_feed_the_mind",
    ]);
    expect(JSON.stringify(projectStateForPlayer(n, "guest"))).not.toMatch(
      /offeredSpells|spell_mists_of_releh_01/,
    );
    expect(choose(n, c, [], "guest")).toMatchObject({ ok: false });
    expect(choose(n, c, ["spell_mists_of_releh_01"])).toMatchObject({
      ok: false,
    });
  });
  it("rejects stale physical holdings even on empty restored selection", () => {
    const { s, c } = fixture();
    const n = json(start(s, c));
    const inv = n.privateState.spells!;
    inv.heldByPlayer.host![0] = "spell_mists_of_releh_02";
    inv.deck[inv.deck.indexOf("spell_mists_of_releh_02")] =
      "spell_mists_of_releh_01";
    const before = json(n);
    expect(choose(n, c, [])).toMatchObject({ ok: false });
    expect(n).toEqual(before);
  });
  for (const partial of [false, true])
    it(`prevention changes actual-loss Madness (${partial})`, () => {
      const { s, c } = fixture();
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
      s.players[1]!.assetIds = ["whiskey"];
      let n = ok(choose(start(s, c), c, []));
      expect(n.pendingDecision!.playerId).toBe("guest");
      n = ok(choose(json(n), c, [partial ? "whiskey:prevent-1" : "whiskey"]));
      expect(n.players[0]!.sanity).toBe(partial ? 4 : 5);
      expect(n.players[0]!.conditionIds).toHaveLength(partial ? 1 : 0);
    });
  it("one discard fixes loss at one and preserves physical conservation", () => {
    const { s, c } = fixture();
    const n = ok(choose(start(s, c), c, ["spell_feed_the_mind"]));
    expect(n.players[0]!.sanity).toBe(4);
    expect(n.players[0]!.conditionIds).toHaveLength(1);
    expect(validateSpellInventory(n, c.spells!)).toBeUndefined();
  });
  it("rejects invalid return shuffle without applying any partial discard", () => {
    const { s, c } = fixture();
    const n = start(s, c);
    const before = json(n);
    const r = executeCommand(
      n,
      "host",
      {
        type: "RESOLVE_DECISION",
        decisionId: n.pendingDecision!.id,
        selectedOptionIds: ["spell_feed_the_mind"],
      },
      c,
      { ...ctx(), shuffle: () => [] },
    );
    expect(r).toMatchObject({ ok: false });
    expect(n).toEqual(before);
  });
  it("rejects duplicate physical copies before offering a choice", () => {
    const { s, c } = fixture();
    s.privateState.spells!.deck.push("spell_feed_the_mind_01");
    expect(
      executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, ctx()),
    ).toMatchObject({ ok: false });
  });
  it("lethal loss skips Madness and resumes the next seat once after defeat", () => {
    const { s, c } = fixture();
    s.players[0]!.sanity = 1;
    let n = ok(choose(start(s, c), c, []));
    expect(n.pendingDefeat?.playerId).toBe("host");
    expect(n.players[0]!.conditionIds).toHaveLength(0);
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
    expect(n.players[1]!.sanity).toBe(5);
    expect(n.currentMythosCardId).toBeUndefined();
  });
});
