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
function legacyFixture(count = 3) {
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

const key = "artifact_the_silver_key";
function fixture(count = 3, holder = "guest") {
  const { s, c } = legacyFixture(count);
  s.turnNumber = 1;
  s.players.forEach((p) => (p.artifactIds = p.id === holder ? [key] : []));
  s.privateState.deckOrderById.artifacts = [];
  s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  c.artifacts = [
    {
      id: key,
      traits: ["item", "magical"],
      engineEffects: [
        {
          type: "clue_discount_and_other_world_reroll",
          clueDiscount: 1,
          rerollDice: 1,
        },
      ],
    },
  ];
  const p = s.players.find((p) => p.id === holder)!;
  s.privateState.tokenPoolById.clues!.push(
    ...s.privateState.tokenPoolById[`held_clues:${p.id}`]!,
  );
  s.privateState.tokenPoolById[`held_clues:${p.id}`] = [];
  p.clues = 0;
  return { s, c };
}
const offer = (s: GameState, c: GameContent) => ok(start(s, c)).state;
const proposal = (s: GameState, c: GameContent) =>
  ok(resolve(offer(s, c), c, ["silver-key:guest", "pay:host:1"])).state;
describe("Silver Key group contribution and holder consent", () => {
  it("offers the zero-Clue holder's unit at unchanged nominal group cost", () => {
    const { s, c } = fixture();
    const p = offer(s, c);
    expect(p.pendingDecision?.optionIds).toContain("silver-key:guest");
    expect(p.pendingDecision?.maxSelections).toBe(2);
  });
  it("asks colleague consent before any cost, then pays atomically after JSON restore", () => {
    const { s, c } = fixture();
    const p = proposal(s, c),
      before = json(p);
    expect(p.pendingDecision).toMatchObject({
      playerId: "guest",
      continuation: "mythos_all_for_nothing_key_consent",
      minSelections: 1,
      maxSelections: 1,
      optionIds: ["accept", "decline"],
    });
    expect(p.players.map((p) => p.clues)).toEqual([1, 0, 1]);
    expect(p.privateState.silverKey?.discountUsedRound).toBeUndefined();
    const r = ok(resolve(json(p), c, ["accept"], "guest"));
    expect(p).toEqual(before);
    expect(r.state.privateState.allForNothing).toBeUndefined();
    expect(r.state.players.map((p) => p.clues)).toEqual([0, 0, 1]);
    expect(r.state.privateState.tokenPoolById.clue_discard).toEqual(["c1"]);
    expect(r.state.privateState.silverKey?.discountUsedRound).toBe(1);
    expect(
      r.events.filter((e) => e.type === "ARTIFACT_CLUE_DISCOUNT_USED"),
    ).toEqual([
      {
        type: "ARTIFACT_CLUE_DISCOUNT_USED",
        playerId: "guest",
        artifactId: key,
        nominalClues: 1,
        cluesSpent: 0,
      },
    ]);
    expect(r.events.filter((e) => e.type === "MYTHOS_GROUP_PAYMENT")).toEqual([
      {
        type: "MYTHOS_GROUP_PAYMENT",
        playerId: "host",
        cluesSpent: 1,
        sanitySpent: 0,
      },
      {
        type: "MYTHOS_GROUP_PAYMENT",
        playerId: "guest",
        cluesSpent: 0,
        sanitySpent: 0,
      },
    ]);
    expect(JSON.stringify(projectPublicState(p))).not.toMatch(
      /silverKey|proposal|held_clues|binding/,
    );
  });
  it("Lead's own selection consents immediately at cost1 without moving tokens", () => {
    const { s, c } = fixture(2, "host"),
      tokens = structuredClone(s.privateState.tokenPoolById);
    const r = ok(resolve(offer(s, c), c, ["silver-key:host"]));
    expect(r.state.privateState.allForNothing).toBeUndefined();
    expect(r.state.privateState.tokenPoolById).toEqual(tokens);
    expect(r.state.privateState.silverKey?.discountUsedRound).toBe(1);
  });
  it("decline spends nothing and suppresses this Event's Key unit", () => {
    const { s, c } = fixture(),
      p = proposal(s, c);
    const n = ok(resolve(json(p), c, ["decline"], "guest")).state;
    expect(n.pendingDecision?.playerId).toBe("host");
    expect(n.pendingDecision?.optionIds).not.toContain("silver-key:guest");
    expect(n.players.map((p) => p.clues)).toEqual([1, 0, 1]);
    expect(n.privateState.silverKey?.discountUsedRound).toBeUndefined();
    expect(resolve(n, c, ["silver-key:guest", "pay:host:1"]).ok).toBe(false);
    expect(ok(resolve(n, c, ["return:m1"])).state.completedMysteryIds).toEqual([
      "m2",
    ]);
  });
  it("rejects wrong owner, and replay after acceptance", () => {
    const { s, c } = fixture(),
      p = proposal(s, c);
    expect(resolve(p, c, ["accept"]).ok).toBe(false);
    const done = ok(resolve(p, c, ["accept"], "guest")).state;
    expect(
      executeCommand(
        done,
        "guest",
        {
          type: "RESOLVE_DECISION",
          decisionId: p.pendingDecision!.id,
          selectedOptionIds: ["accept"],
        },
        c,
        ctx(),
      ).ok,
    ).toBe(false);
  });
  it.each([
    "usage",
    "source",
    "proposal",
    "stage",
    "options",
    "clues",
    "missing",
  ])("rejects restored %s tampering before acceptance AND decline", (what) => {
    const { s, c } = fixture(),
      p = json(proposal(s, c));
    const checkpoint = p.privateState.allForNothing! as unknown as Record<
      string,
      unknown
    >;
    if (what === "usage") p.privateState.silverKey!.discountUsedRound = 1;
    if (what === "source") {
      p.players[1]!.artifactIds = [];
      p.privateState.deckOrderById.artifacts = [key];
    }
    if (what === "proposal")
      checkpoint.proposal = ["pay:host:1", "pay:third:1"];
    if (what === "stage") checkpoint.stage = "allocation";
    if (what === "options") p.pendingDecision!.optionIds = ["accept"];
    if (what === "clues") {
      p.players[0]!.clues = 0;
      p.privateState.tokenPoolById.clues!.push("c1");
      p.privateState.tokenPoolById["held_clues:host"] = [];
    }
    if (what === "missing") delete checkpoint.binding;
    const before = json(p);
    for (const choice of ["accept", "decline"])
      expect(resolve(p, c, [choice], "guest").ok).toBe(false);
    expect(p).toEqual(before);
  });
  it.each(["used", "dead", "deck"])(
    "does not offer unavailable Key: %s",
    (why) => {
      const { s, c } = fixture();
      if (why === "used") s.privateState.silverKey!.discountUsedRound = 1;
      if (why === "dead") s.players[1]!.defeated = true;
      if (why === "deck") {
        s.players[1]!.artifactIds = [];
        s.privateState.deckOrderById.artifacts = [key];
      }
      const p = offer(s, c);
      expect(p.pendingDecision?.optionIds).not.toContain("silver-key:guest");
      expect(
        ok(resolve(p, c, ["return:m1"])).state.privateState.silverKey
          ?.discountUsedRound,
      ).toBe(why === "used" ? 1 : undefined);
    },
  );
  it("keeps the no-solved-Mystery Doom branch unchanged", () => {
    const { s, c } = fixture();
    s.privateState.deckOrderById.mysteries!.push(...s.completedMysteryIds);
    s.completedMysteryIds = [];
    const p = offer(s, c);
    expect(p.doom).toBe(7);
    expect(p.pendingDecision).toBeUndefined();
    expect(p.privateState.silverKey?.discountUsedRound).toBeUndefined();
  });
  it("combines distinct Norman and Key units from the same holder", () => {
    const { s, c } = fixture();
    s.players[1]!.investigatorId = "norman_withers";
    const p = offer(s, c),
      consent = ok(resolve(p, c, ["silver-key:guest", "sanity:guest"])).state;
    const done = ok(resolve(json(consent), c, ["accept"], "guest")).state;
    expect(done.players[1]!.sanity).toBe(4);
    expect(done.privateState.silverKey?.discountUsedRound).toBe(1);
    expect(
      done.privateState.investigatorAbilityUsage?.normanClueSubstitutions,
    ).toHaveLength(1);
    expect(done.players.map((p) => p.clues)).toEqual([1, 0, 1]);
  });
  it("uses exact regenerated IDs with colons in holder ID", () => {
    const { s, c } = fixture(2);
    s.players[1]!.id = "guest:with:colons";
    s.privateState.tokenPoolById["held_clues:guest:with:colons"] = [];
    delete s.privateState.tokenPoolById["held_clues:guest"];
    const consent = ok(
      resolve(offer(s, c), c, ["silver-key:guest:with:colons"]),
    ).state;
    expect(
      ok(resolve(consent, c, ["accept"], "guest:with:colons")).state
        .privateState.silverKey?.discountUsedRound,
    ).toBe(1);
  });
  it("rolls back all contributions and Key use after invalid Clue recycling shuffle", () => {
    const { s, c } = fixture();
    s.privateState.tokenPoolById.clue_discard!.push(
      ...s.privateState.tokenPoolById.clues!,
    );
    s.privateState.tokenPoolById.clues = [];
    const p = proposal(s, c),
      before = json(p),
      random = ctx();
    random.shuffle = () => [];
    expect(resolve(p, c, ["accept"], "guest", random).ok).toBe(false);
    expect(p).toEqual(before);
  });
  it.each([
    "definition",
    "missing-ledger",
    "missing-binding",
    "colleague-ledger",
  ])("fails closed for production %s even on Mystery return", (what) => {
    const { s, c } = fixture(),
      p = offer(s, c);
    if (what === "definition") c.artifacts![0]!.engineEffects = [];
    if (what === "missing-ledger") p.privateState.silverKey = undefined;
    if (what === "missing-binding") p.privateState.allForNothing!.binding = "";
    if (what === "colleague-ledger")
      p.privateState.silverKey!.discountUsedRound = 1;
    expect(resolve(p, c, ["return:m1"]).ok).toBe(false);
  });
});
