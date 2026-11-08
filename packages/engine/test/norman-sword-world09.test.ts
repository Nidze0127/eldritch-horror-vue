import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext, holdSpell } from "./spell-fixtures.js";
function setup() {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_09", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  let die = 1; const ctx = { ...spellContext, rollDie: () => die };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], actor = "host") => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  return { state, content, card, sword, ctx, good, choose, success: () => { die = 6; }, fail: () => { die = 1; } };
}
it.each(["accept-norman", "accept-silver-key", "skip"])("resolves failed Will with %s", option => {
  const f = setup();
  const start = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  const pending = f.good(f.choose(start, []));
  expect(pending.pendingDecision!.optionIds).toContain(option);
  expect(f.choose(pending, [option], "guest").ok).toBe(false);
  const changed = structuredClone(pending); changed.activeGateIds = [];
  expect(f.choose(changed, [option]).ok).toBe(false);
  const done = f.good(f.choose(JSON.parse(JSON.stringify(pending)), [option]));
  expect(done.players[0]!.sanity).toBe(f.state.players[0]!.sanity - (option === "accept-norman" ? 1 : 0));
  expect(done.privateState.silverKey!.discountUsedRound).toBe(option === "accept-silver-key" ? 1 : undefined);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([f.card]);
  expect((done.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(option === "skip");
});
it("uses Norman's Sanity reroll and closes the physical Gate after Lore", () => {
  const f = setup();
  const start = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  f.success();
  const rerolled = f.good(f.choose(start, ["norman-sanity:0"]));
  expect(rerolled.players[0]!.sanity).toBe(f.state.players[0]!.sanity - 1);
  const lore = f.good(f.choose(rerolled, []));
  expect(lore.activeTest!.skill).toBe("lore");
  expect(lore.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const done = f.good(f.choose(lore, []));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([f.card]);
});
it("spends exactly one physical Clue without consuming the discount", () => {
  const f = setup(); f.content.clues = [{ id: "clue-0", locationId: "arkham" }];
  f.state.players[0]!.clues = 1; f.state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  const pending = f.good(f.choose(start, [])); const done = f.good(f.choose(pending, ["accept"]));
  expect(done.players[0]!.clues).toBe(0); expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
});
it.each(["sword", "checkpoint", "tree"])("rejects altered %s during continuation", field => {
  const f = setup(); const start = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  const changed = structuredClone(start), content = structuredClone(f.content);
  if (field === "sword") changed.players[0]!.artifactIds = ["artifact_the_silver_key"];
  if (field === "checkpoint") delete changed.privateState.silverKeyEncounter;
  if (field === "tree") content.otherWorldEncounters!.find(c => c.id === f.card)!.sections.initial = { kind: "effects", effects: [] };
  const before = structuredClone(changed);
  expect(executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: [] }, content, f.ctx).ok).toBe(false);
  expect(changed).toEqual(before);
});
it("retains the Gate and loses Health on failed Lore", () => {
  const f = setup(); f.success();
  const start = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  f.fail();
  const lore = f.good(f.choose(start, []));
  const done = f.good(f.choose(lore, []));
  expect(done.players[0]!.health).toBe(f.state.players[0]!.health - 2);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([f.card]);
});
