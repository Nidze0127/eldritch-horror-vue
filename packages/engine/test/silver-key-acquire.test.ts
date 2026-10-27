import { describe, expect, it } from "vitest";
import { executeCommand, projectPublicState, type GameContent, type GameState } from "../src/index.js";
import { normanContent, normanState } from "./norman-spell-fixtures.js";
import { castingContext, unwrap } from "./spell-casting-fixtures.js";

const key = "artifact_the_silver_key";
const content = { ...normanContent, artifacts: [{ id: key, traits: ["item", "magical"], engineEffects: [
  { type: "clue_discount_and_other_world_reroll", clueDiscount: 1, rerollDice: 1 },
] }], clues: [{ id: "c1", locationId: "arkham" }, { id: "c2", locationId: "london" }] } as GameContent;
function fixture(clues = 0): GameState {
  const s = normanState(); s.turnNumber = 1;
  s.players[0]!.investigatorId = "mark_harrigan"; s.players[0]!.artifactIds = [key]; s.players[0]!.clues = clues;
  s.reserveAssetIds = ["a", "b", "c", "d"]; s.privateState.deckOrderById.assets = [];
  s.privateState.deckOrderById.artifacts = [];
  s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  s.privateState.tokenPoolById.clues = ["c1", "c2"].slice(clues);
  s.privateState.tokenPoolById["held_clues:host"] = ["c1", "c2"].slice(0, clues);
  return s;
}
function begin(s = fixture(), data = content) { return unwrap(executeCommand(s, "host", { type: "ACQUIRE_ASSETS" }, data, castingContext([1, 2]))); }
function choose(s: GameState, selections: string[], actor = "host", data = content) {
  return executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: selections }, data, castingContext([6]));
}
describe("Silver Key acquisition test payment", () => {
  it("offers an initial zero-Clue checkpoint, pays zero and preserves physical tokens", () => {
    const original = fixture(), pending = begin(original);
    expect(pending.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    const result = choose(pending, ["silver-key-discount:0"]), next = unwrap(result);
    expect(next.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(next.privateState.tokenPoolById).toEqual(original.privateState.tokenPoolById);
    expect(next.pendingDecision!.continuation).toBe("acquire_assets_purchase");
    expect(next.pendingDecision!.selectionBudget).toBe(1);
    if (result.ok) {
      expect(result.events.filter(e => e.type === "ARTIFACT_CLUE_DISCOUNT_USED")).toHaveLength(1);
      expect(result.events.some(e => e.type === "CLUE_SPENT_FOR_REROLL")).toBe(false);
    }
    expect(original.privateState.silverKey!.discountUsedRound).toBeUndefined();
  });
  it("retains ordinary payment after discount and never repeats discount", () => {
    const pending = begin(fixture(1));
    const free = unwrap(choose(pending, ["silver-key-discount:0"]));
    expect(free.pendingDecision!.optionIds).toContain("die-0");
    expect(free.pendingDecision!.optionIds).not.toContain("silver-key-discount:0");
    const paid = unwrap(choose(JSON.parse(JSON.stringify(free)), ["die-1"]));
    expect(paid.players[0]!.clues).toBe(0);
    expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["c1"]);
    expect(paid.privateState.silverKey!.discountUsedRound).toBe(1);
  });
  it("ordinary payment and decline preserve the optional round use", () => {
    const paid = unwrap(choose(begin(fixture(1)), ["die-0"]));
    expect(paid.privateState.silverKey!.discountUsedRound).toBeUndefined();
    expect(paid.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    let declined = unwrap(choose(begin(), []));
    expect(declined.privateState.silverKey!.discountUsedRound).toBeUndefined();
    declined = unwrap(choose(declined, [])); declined = unwrap(choose(declined, []));
    expect(declined.actionsRemaining).toBe(1);
    expect(declined.performedActions.filter(a => a === "acquire_assets")).toHaveLength(1);
  });
  it("keeps Norman's payment independent", () => {
    const s = fixture(); s.players[0]!.investigatorId = "norman_withers";
    const pending = begin(s), free = unwrap(choose(pending, ["silver-key-discount:0"]));
    expect(free.pendingDecision!.optionIds).toContain("norman-sanity:0");
    expect(free.players[0]!.sanity).toBe(7);
    expect(unwrap(choose(free, ["norman-sanity:1"])).players[0]!.sanity).toBe(6);
  });
  it("restores JSON owner choices without exposing private source", () => {
    const pending = JSON.parse(JSON.stringify(begin()));
    expect(choose(pending, ["silver-key-discount:0"], "guest").ok).toBe(false);
    expect(JSON.stringify(projectPublicState(pending))).not.toMatch(/silverKeyAcquire|silverKey|held_clues/);
    const next = unwrap(choose(pending, ["silver-key-discount:1"]));
    expect(choose(next, ["silver-key-discount:1"]).ok).toBe(false);
  });
  it("rejects restored source, usage, test and decision substitution even on decline", () => {
    for (const mutate of [
      (s: GameState) => { delete s.privateState.silverKeyAcquire; },
      (s: GameState) => { s.privateState.silverKey!.discountUsedRound = 1; },
      (s: GameState) => { s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts = [key]; },
      (s: GameState) => { s.activeTest!.dice[0] = 6; s.activeTest!.successes = 1; },
      (s: GameState) => { s.pendingDecision!.optionLabels = {}; },
      (s: GameState) => { s.pendingDecision!.id = "forged"; },
    ]) {
      const pending = begin(); mutate(pending); const before = structuredClone(pending), ctx = castingContext([3]);
      const result = executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
      expect(result.ok).toBe(false); expect(pending).toEqual(before); expect(ctx.rollDie()).toBe(3);
    }
  });
  it("rejects malformed production source before initial RNG", () => {
    const s = fixture(), ctx = castingContext([4]), bad = structuredClone(content);
    bad.artifacts![0]!.traits = ["item"];
    expect(executeCommand(s, "host", { type: "ACQUIRE_ASSETS" }, bad, ctx).ok).toBe(false);
    expect(ctx.rollDie()).toBe(4);
  });
  it("rejects inconsistent physical Clues before initial RNG even for zero cost", () => {
    const s = fixture(), ctx = castingContext([4]); s.privateState.tokenPoolById.clues = ["c1"];
    expect(executeCommand(s, "host", { type: "ACQUIRE_ASSETS" }, content, ctx).ok).toBe(false);
    expect(ctx.rollDie()).toBe(4);
  });
  it("guards applicable Trish before initial RNG but allows a one-die test", () => {
    const s = fixture(); s.players[1]!.investigatorId = "trish_scarborough";
    const ctx = castingContext([4]);
    expect(executeCommand(s, "host", { type: "ACQUIRE_ASSETS" }, content, ctx).ok).toBe(false);
    expect(ctx.rollDie()).toBe(4);
    const one = structuredClone(content);
    one.investigators.mark_harrigan!.skills.influence = 1;
    expect(begin(s, one).pendingDecision!.optionIds).toContain("silver-key-discount:0");
  });
});
