import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext, holdSpell } from "./spell-fixtures.js";
function setup() {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_17", sword = "artifact_sword_of_saint_jerome";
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
  const f = setup();
  const start = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  const lore = f.good(f.choose(start, []));
  const done = f.good(f.choose(lore, []));
  expect(done.players[0]!.health).toBe(f.state.players[0]!.health - 2);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([f.card]);
});

it.each(["die-0", "silver-key-discount:0", "silver-key-reroll:0"])("uses %s with physical Clue accounting", option => {
  const f = setup(); f.content.clues = [{ id: "clue-0", locationId: "arkham" }];
  f.state.players[0]!.clues = 1; f.state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  f.success(); const paid = f.good(f.choose(start, [option]));
  expect(paid.players[0]!.clues).toBe(option === "die-0" ? 0 : 1);
  expect(paid.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "die-0" ? ["clue-0"] : []);
  expect(paid.privateState.silverKey!.discountUsedRound).toBe(option === "silver-key-discount:0" ? 1 : undefined);
});
it("keeps Norman with Statue unsupported before rolling", () => {
  const f = setup(); const statue = "artifact_grotesque_statue";
  f.state.players[0]!.artifactIds!.push(statue);
  f.state.privateState.deckOrderById.artifacts = f.state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  let rolls = 0; const before = structuredClone(f.state);
  const result = resolveOtherWorldEncounter(f.state, "host", "gate", f.content, { ...f.ctx, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0); expect(f.state).toEqual(before);
});
it("loses Sanity on failed Lore after successful Will without consuming the discount", () => {
  const f = setup(); f.success();
  const first = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  f.fail(); const lore = f.good(f.choose(first, [])); const done = f.good(f.choose(lore, []));
  expect(done.players[0]!.sanity).toBe(f.state.players[0]!.sanity - 1);
  expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([f.card]);
});

it("closes the physical Gate after failed Will and successful Lore minus one", () => {
  const f = setup();
  const first = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  f.success(); const lore = f.good(f.choose(first, []));
  expect(lore.activeTest!.skill).toBe("lore");
  const done = f.good(f.choose(lore, []));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([f.card]);
});
it.each(["gate", "clue", "seal", "sword"])("rejects damaged %s before consuming a Clue or rolling", field => {
  const f = setup(); f.content.clues = [{ id: "clue-0", locationId: "arkham" }];
  f.state.players[0]!.clues = 1; f.state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const first = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.ctx));
  const bad = structuredClone(first);
  if (field === "gate") bad.activeGateIds = [];
  if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "seal") delete bad.privateState.silverKeyEncounter;
  if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== f.sword);
  const before = structuredClone(bad); let rolls = 0;
  const result = executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: ["die-0"] }, f.content, { ...f.ctx, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0);
});
it.each(["peer-trish", "foreign-artifact"])("keeps %s unsupported for Norman", variant => {
  const f = setup(); f.state.players[1]!.locationId = f.state.players[0]!.locationId;
  if (variant === "peer-trish") f.state.players[1]!.investigatorId = "trish_scarborough";
  else { const ruby = "artifact_ruby_of_rlyeh"; f.state.players[1]!.artifactIds = [ruby]; f.state.privateState.deckOrderById.artifacts = f.state.privateState.deckOrderById.artifacts!.filter(id => id !== ruby); }
  let rolls = 0; const before = structuredClone(f.state);
  const result = resolveOtherWorldEncounter(f.state, "host", "gate", f.content, { ...f.ctx, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0); expect(f.state).toEqual(before);
});
