import { describe, expect, it } from "vitest";
import { executeCommand, projectPublicState, type GameContent, type GameState } from "../src/index.js";
import { normanContent, normanState } from "./norman-spell-fixtures.js";
import { castingContext, unwrap } from "./spell-casting-fixtures.js";

const key = "artifact_the_silver_key";
const content = { ...normanContent, artifacts: [{ id: key, traits: ["item", "magical"], engineEffects: [
  { type: "clue_discount_and_other_world_reroll", clueDiscount: 1, rerollDice: 1 },
] }], clues: [{ id: "c1", locationId: "arkham" }] } as GameContent;
function fixture(clues = 0): GameState {
  const s = normanState(); s.turnNumber = 1;
  s.players[0]!.investigatorId = "mark_harrigan"; s.players[0]!.artifactIds = [key]; s.players[0]!.clues = clues;
  s.privateState.deckOrderById.artifacts = [];
  s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  s.privateState.tokenPoolById.clues = clues ? [] : ["c1"];
  s.privateState.tokenPoolById["held_clues:host"] = clues ? ["c1"] : [];
  return s;
}
function begin(s = fixture(), data = content) { return unwrap(executeCommand(s, "host", { type: "CAST_SPELL", spellId: "spell_feed_the_mind" }, data, castingContext([1, 2]))); }
function choose(s: GameState, selections: string[], owner = "host", data = content) {
  return executeCommand(s, owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: selections }, data, castingContext([6]));
}

describe("Silver Key Spell payment", () => {
  it("offers at zero Clues, pays no physical token and completes the original reverse once", () => {
    const s = fixture(), pending = begin(s);
    expect(pending.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    const result = choose(pending, ["silver-key-discount:0"]), target = unwrap(result);
    expect(target.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(target.privateState.tokenPoolById).toEqual(s.privateState.tokenPoolById);
    expect(target.pendingDecision!.kind).toBe("spell_target");
    expect(result.ok && result.events.filter(e => e.type === "ARTIFACT_CLUE_DISCOUNT_USED")).toHaveLength(1);
    let next = unwrap(choose(JSON.parse(JSON.stringify(target)), ["guest"]));
    next = unwrap(choose(next, ["improve:lore:1"], "guest"));
    expect(next.pendingDecision!.optionIds).toContain("discard_spell");
    next = unwrap(choose(next, ["discard_spell"]));
    expect(next.privateState.spellCasting!.pending).toBeUndefined();
    expect(next.actionsRemaining).toBe(1);
    expect(next.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(s.privateState.silverKey!.discountUsedRound).toBeUndefined();
  });
  it("retains ordinary and Norman alternatives and a consumed round discount", () => {
    const s = fixture(1); s.players[0]!.investigatorId = "norman_withers";
    const pending = begin(s);
    expect(pending.pendingDecision!.optionIds).toContain("norman-sanity:0");
    let next = unwrap(choose(pending, ["die-0"]));
    expect(next.privateState.silverKey!.discountUsedRound).toBeUndefined();
    expect(next.privateState.tokenPoolById.clue_discard).toEqual(["c1"]);
    next = unwrap(choose(next, ["silver-key-discount:1"]));
    expect(next.pendingDecision!.optionIds).not.toContain("silver-key-discount:0");
    expect(next.pendingDecision!.optionIds).toContain("norman-sanity:0");
    expect(unwrap(choose(next, ["norman-sanity:0"])).players[0]!.sanity).toBe(6);
    const used = fixture(); used.privateState.silverKey!.discountUsedRound = 1;
    expect(begin(used).pendingDecision!.continuation).toBe("spell_cast_choice");
  });
  it("preserves use on decline and enforces owner and private projection", () => {
    const pending = begin();
    expect(choose(pending, ["silver-key-discount:0"], "guest").ok).toBe(false);
    expect(JSON.stringify(projectPublicState(pending))).not.toMatch(/silverKeySpell|silverKey|held_clues/);
    const next = unwrap(choose(JSON.parse(JSON.stringify(pending)), []));
    expect(next.privateState.silverKey!.discountUsedRound).toBeUndefined();
    expect(choose(next, ["silver-key-discount:0"]).ok).toBe(false);
  });
  it("rejects restored substitutions on decline before consuming RNG", () => {
    for (const mutate of [
      (s: GameState) => { delete (s.privateState as unknown as Record<string, unknown>).silverKeySpell; },
      (s: GameState) => { s.privateState.silverKey!.discountUsedRound = 1; },
      (s: GameState) => { s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts = [key]; },
      (s: GameState) => { s.activeTest!.dice[0] = 3; },
      (s: GameState) => { s.pendingDecision!.optionLabels = {}; },
      (s: GameState) => { s.privateState.spellCasting!.pending!.sourcePhysicalId = "spell_feed_the_mind_02"; },
    ]) {
      const pending = begin(); mutate(pending); const before = structuredClone(pending), ctx = castingContext([3]);
      expect(executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [] }, content, ctx).ok).toBe(false);
      expect(pending).toEqual(before); expect(ctx.rollDie()).toBe(3);
    }
  });
  it("binds later Spell choices and source absence", () => {
    const target = unwrap(choose(begin(), ["silver-key-discount:0"]));
    target.privateState.silverKey!.discountUsedRound = undefined;
    expect(choose(target, ["guest"]).ok).toBe(false);
    const absent = fixture(); absent.players[0]!.artifactIds = []; absent.privateState.deckOrderById.artifacts = [key];
    absent.players[0]!.clues = 1; absent.privateState.tokenPoolById.clues = []; absent.privateState.tokenPoolById["held_clues:host"] = ["c1"];
    const paused = begin(absent); paused.players[0]!.artifactIds = [key]; paused.privateState.deckOrderById.artifacts = [];
    expect(choose(paused, []).ok).toBe(false);
  });
  it("validates production definition and physical Clues before initial RNG", () => {
    for (const bad of ["definition", "clues"]) {
      const s = fixture(), data = structuredClone(content), ctx = castingContext([4]);
      if (bad === "definition") data.artifacts![0]!.traits = ["item"];
      else s.privateState.tokenPoolById.clues = [];
      expect(executeCommand(s, "host", { type: "CAST_SPELL", spellId: "spell_feed_the_mind" }, data, ctx).ok).toBe(false);
      expect(ctx.rollDie()).toBe(4);
    }
  });
  it("guards applicable zero-Clue Trish before RNG while allowing one die", () => {
    const s = fixture(); s.players[1]!.investigatorId = "trish_scarborough";
    const ctx = castingContext([4]);
    expect(executeCommand(s, "host", { type: "CAST_SPELL", spellId: "spell_feed_the_mind" }, content, ctx).ok).toBe(false);
    expect(ctx.rollDie()).toBe(4);
    const one = structuredClone(content); one.investigators.mark_harrigan!.skills.lore = 2;
    expect(begin(s, one).pendingDecision!.optionIds).toContain("silver-key-discount:0");
  });
  it("finishes a legal one-die cast after its own Lore improvement beside Trish", () => {
    const s = fixture(), data = structuredClone(content);
    s.players[1]!.investigatorId = "trish_scarborough";
    data.investigators.mark_harrigan!.skills.lore = 2;
    let next = unwrap(executeCommand(s, "host", { type: "CAST_SPELL", spellId: "spell_feed_the_mind" }, data, castingContext([6])));
    next = unwrap(choose(next, [], "host", data));
    next = unwrap(choose(next, ["host"], "host", data));
    next = unwrap(choose(next, ["improve:lore:1"], "host", data));
    expect(next.players[0]!.skillImprovements.lore).toBe(1);
    next = unwrap(choose(JSON.parse(JSON.stringify(next)), ["discard_spell"], "host", data));
    expect(next.privateState.spellCasting!.pending).toBeUndefined();
    expect(next.privateState.silverKey!.discountUsedRound).toBeUndefined();
  });
});
