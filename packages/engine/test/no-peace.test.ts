import { describe, expect, it, vi } from "vitest";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import { executeCommand, openReplacementWindow, projectPublicState, type CommandResult, type GameState } from "../src/index.js";
import { validateSpellInventory } from "../src/spells.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";

function fixture() {
  const s = spellState();
  Object.assign(s, { phase: "mythos", currentMythosCardId: "mythos_green_12", currentMythosIconIndex: 3, actionsRemaining: 0, stateVersion: 12 });
  const c = structuredClone(spellContent);
  c.assets = [...c.assets, { id: "e", value: 1, engineEffects: [] }];
  c.mythosCards = baseGameMythosCards;
  c.conditions = [{ id: "condition_cursed_01", kind: "cursed", backEffect: { type: "discard" } }, { id: "condition_blessed_01", kind: "blessed" }];
  c.clues = [{ id: "clue1", locationId: "arkham" }, { id: "clue2", locationId: "london" }];
  c.artifacts = [{ id: "artifact_a" }, { id: "artifact_b" }, { id: "artifact_c" }];
  s.reserveAssetIds = ["c"]; s.assetDiscardIds = ["d"];
  s.players[0]!.assetIds = ["b"];
  s.players[0]!.artifactIds = ["artifact_b"];
  s.privateState.deckOrderById.assets = ["e"];
  s.privateState.deckOrderById.artifacts = ["artifact_c"];
  s.privateState.tokenPoolById = { clues: ["clue2"], clue_discard: [], "held_clues:host": [], "held_clues:guest": [], "defeated_clues:lily_chen": ["clue1"], "condition:cursed": ["condition_cursed_01"] };
  s.defeatedInvestigators = [{ investigatorId: "lily_chen", locationId: "arkham", cause: "health", assetIds: ["a"], artifactIds: ["artifact_a"], clues: 1, travelTickets: ["train"] }];
  const inventory = s.privateState.spells!;
  inventory.heldByDefeatedInvestigator.lily_chen = [inventory.deck.pop()!];
  return { s, c };
}
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const run = (s: GameState, c = fixture().c, context = spellContext, actor = "host") => executeCommand(s, actor, { type: "ADVANCE_MYTHOS" }, c, context);
function ok(r: CommandResult) { if (!r.ok) throw new Error(r.error.code + ": " + r.error.message); return r.state; }
const boxed = (s: GameState) => (s as GameState & { boxedInvestigatorIds?: string[] }).boxedInvestigatorIds;

describe("No Peace for the Fallen", () => {
  it("immediately recycles single-sided discards when their decks are empty", () => {
    const { s, c } = fixture();
    s.assetDiscardIds.push(...s.privateState.deckOrderById.assets!.splice(0));
    s.artifactDiscardIds = s.privateState.deckOrderById.artifacts!.splice(0);
    const shuffle = vi.fn(spellContext.shuffle), after = ok(run(s, c, { ...spellContext, shuffle }));
    expect(after.assetDiscardIds).toEqual([]);
    expect(after.privateState.deckOrderById.assets).toEqual(["d", "e", "a"]);
    expect(after.artifactDiscardIds).toEqual([]);
    expect(after.privateState.deckOrderById.artifacts).toEqual(["artifact_c", "artifact_a"]);
    expect(shuffle).toHaveBeenCalledTimes(3);
    expect(after.players[0]!.clues).toBe(0);
  });
  it("rolls back invalid empty-deck discard recycling", () => {
    const { s, c } = fixture();
    s.assetDiscardIds.push(...s.privateState.deckOrderById.assets!.splice(0));
    const before = json(s);
    const shuffle: typeof spellContext.shuffle = items => items.length === 3 ? [] : [...items];
    expect(run(s, c, { ...spellContext, shuffle })).toMatchObject({ ok: false });
    expect(s).toEqual(before);
  });
  it("discards every defeated possession, boxes identities, gains Cursed and completes once", () => {
    const { s, c } = fixture(), original = json(s), shuffle = vi.fn(spellContext.shuffle);
    const after = ok(run(json(s), c, { ...spellContext, shuffle }));
    expect(after.defeatedInvestigators).toEqual([]);
    expect(boxed(after)).toEqual(["lily_chen"]);
    expect(after.assetDiscardIds).toEqual(["d", "a"]);
    expect(after.artifactDiscardIds).toEqual(["artifact_a"]);
    expect(after.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);
    expect(after.privateState.tokenPoolById["defeated_clues:lily_chen"]).toBeUndefined();
    expect(after.privateState.spells!.heldByDefeatedInvestigator).toEqual({});
    expect(after.privateState.spells!.deck).toHaveLength(20);
    expect(validateSpellInventory(after, c.spells!)).toBeUndefined();
    expect(shuffle).toHaveBeenCalledTimes(1);
    expect(after.players[0]!.conditionIds).toEqual(["condition_cursed_01"]);
    expect(after.players[0]!.assetIds).toEqual(["b"]);
    expect(after.players[0]!.artifactIds).toEqual(["artifact_b"]);
    expect(after.currentMythosCardId).toBeUndefined();
    expect(after.replacementWindow).toBe(true);
    expect(after.stateVersion).toBe(13);
    expect(s).toEqual(original);
    expect(run(after, c)).toMatchObject({ ok: false });
    expect(JSON.stringify(projectPublicState(after))).not.toContain("spell_" + "wither_01");
    expect(projectPublicState(after)).not.toHaveProperty("privateState");
  });
  it("handles no defeated sheets and old JSON without boxed IDs", () => {
    const { s, c } = fixture();
    s.defeatedInvestigators = []; s.assetDiscardIds.push("a"); s.artifactDiscardIds = ["artifact_a"];
    s.privateState.tokenPoolById.clue_discard = s.privateState.tokenPoolById["defeated_clues:lily_chen"]!;
    delete s.privateState.tokenPoolById["defeated_clues:lily_chen"];
    s.privateState.spells!.deck.push(...s.privateState.spells!.heldByDefeatedInvestigator.lily_chen!);
    s.privateState.spells!.heldByDefeatedInvestigator = {};
    const shuffle = vi.fn(spellContext.shuffle), after = ok(run(json(s), c, { ...spellContext, shuffle }));
    expect(after.players[0]!.conditionIds).toEqual(["condition_cursed_01"]);
    expect(shuffle).not.toHaveBeenCalled();
  });
  it("handles multiple sheets and preserves historical boxed IDs", () => {
    const { s, c } = fixture();
    Object.assign(s, { boxedInvestigatorIds: ["jim_culver"] });
    s.defeatedInvestigators!.push({ investigatorId: "akachi_onyele", locationId: "london", cause: "sanity", assetIds: [], clues: 0, travelTickets: [] });
    s.privateState.tokenPoolById["defeated_clues:akachi_onyele"] = [];
    expect(boxed(ok(run(json(s), c)))).toEqual(["jim_culver", "lily_chen", "akachi_onyele"]);
  });
  it("resolves a restored zero-Clue sheet with an absent pool and an empty stale pool", () => {
    const { s, c } = fixture();
    s.defeatedInvestigators!.push({ investigatorId: "akachi_onyele", locationId: "london", cause: "health", assetIds: [], clues: 0, travelTickets: [] });
    s.privateState.tokenPoolById["defeated_clues:stale"] = [];
    const after = ok(run(json(s), c));
    expect(after.defeatedInvestigators).toEqual([]);
    expect(after.privateState.tokenPoolById.clue_discard).toEqual(["clue1"]);
  });
  it("cancels Blessed instead of drawing Cursed", () => {
    const { s, c } = fixture(); s.players[0]!.conditionIds = ["condition_blessed_01"];
    const after = ok(run(s, c));
    expect(after.players[0]!.conditionIds).toEqual([]);
    expect(after.privateState.tokenPoolById["condition:blessed"]).toEqual(["condition_blessed_01"]);
  });
  it("resolves an already-held Cursed reverse through the existing lifecycle", () => {
    const { s, c } = fixture(); s.players[0]!.conditionIds = ["condition_cursed_01"];
    s.privateState.tokenPoolById["condition:cursed"] = [];
    expect(ok(run(s, c)).players[0]!.conditionIds).toEqual([]);
  });
  for (const bad of ["missing clue", "duplicate clue", "duplicate asset", "missing asset", "duplicate artifact", "duplicate spell", "duplicate sheet", "boxed sheet", "clue count", "orphan clue"] as const)
    it(`rejects ${bad} before randomness or disposal`, () => {
      const { s, c } = fixture();
      if (bad === "missing clue") delete s.privateState.tokenPoolById["defeated_clues:lily_chen"];
      if (bad === "duplicate clue") s.privateState.tokenPoolById.clues!.push("clue1");
      if (bad === "duplicate asset") s.reserveAssetIds.push("a");
      if (bad === "missing asset") s.privateState.deckOrderById.assets!.push("unknown");
      if (bad === "duplicate artifact") s.artifactDiscardIds = ["artifact_a"];
      if (bad === "duplicate spell") s.privateState.spells!.deck.push(s.privateState.spells!.heldByDefeatedInvestigator.lily_chen![0]!);
      if (bad === "duplicate sheet") s.defeatedInvestigators!.push(structuredClone(s.defeatedInvestigators![0]!));
      if (bad === "boxed sheet") Object.assign(s, { boxedInvestigatorIds: ["lily_chen"] });
      if (bad === "clue count") s.defeatedInvestigators![0]!.clues = 0;
      if (bad === "orphan clue") s.privateState.tokenPoolById["defeated_clues:akachi_onyele"] = [s.privateState.tokenPoolById.clues!.pop()!];
      const original = json(s), shuffle = vi.fn(spellContext.shuffle), drawToken = vi.fn(spellContext.drawToken);
      expect(run(s, c, { ...spellContext, shuffle, drawToken })).toMatchObject({ ok: false });
      expect(s).toEqual(original); expect(shuffle).not.toHaveBeenCalled(); expect(drawToken).not.toHaveBeenCalled();
    });
  it("rolls back disposal when final Cursed cannot be gained", () => {
    const { s, c } = fixture(); s.privateState.tokenPoolById["condition:cursed"] = [];
    const before = json(s); expect(run(s, c)).toMatchObject({ ok: false, error: { code: "CONDITION_UNAVAILABLE" } }); expect(s).toEqual(before);
  });
  it("rejects invalid Spell shuffle without partial disposal", () => {
    const { s, c } = fixture(), before = json(s);
    expect(run(s, c, { ...spellContext, shuffle: () => [] })).toMatchObject({ ok: false }); expect(s).toEqual(before);
  });
  it("rejects guest commands and overshot icon cursor", () => {
    const { s, c } = fixture(); expect(run(s, c, spellContext, "guest")).toMatchObject({ ok: false });
    s.currentMythosIconIndex = 4; expect(run(s, c)).toMatchObject({ ok: false });
  });
  it("keeps boxed investigators unavailable for replacement after JSON", () => {
    const { s, c } = fixture(), after = json(ok(run(s, c)));
    after.players[1]!.defeated = true;
    expect(executeCommand(after, "guest", { type: "REPLACE_INVESTIGATOR", investigatorId: "lily_chen" }, c, spellContext)).toMatchObject({ ok: false, error: { code: "INVESTIGATOR_TAKEN" } });
  });
  it("counts boxed identities when deciding that replacement supply is exhausted", () => {
    const { s, c } = fixture(), after = json(ok(run(s, c)));
    after.players[1]!.defeated = true;
    expect(ok(openReplacementWindow(after, c)).players[1]!.eliminated).toBe(true);
  });
});
