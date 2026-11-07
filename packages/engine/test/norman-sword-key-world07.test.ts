import { baseGameInvestigators } from "../../content/src/investigators.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it.each(["silver-key-discount:0", "die-0"])("allows Norman Sanity and %s rerolls with Sword without Statue during Dreamlands 07", payment => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.activeTest!.dicePool).toBe(Math.max(1, content.investigators.norman_withers!.skills.will));
  expect(start.state.pendingDecision!.optionIds).toContain("norman-sanity:0");
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, ctx);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(paid.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const discounted = executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: paid.state.pendingDecision!.id, selectedOptionIds: [payment] }, content, ctx);
  if (!discounted.ok) throw new Error(discounted.error.code);
  expect(discounted.state.privateState.silverKey!.discountUsedRound).toBe(payment === "die-0" ? undefined : 1);
  expect(discounted.state.players[0]!.clues).toBe(payment === "die-0" ? 0 : 1);
  expect(discounted.state.activeTest!.dicePool).toBe(start.state.activeTest!.dicePool);
  expect(discounted.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(payment === "die-0" ? ["clue-0"] : []);
});


it("closes Gate with Norman, Sword without Statue", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  for (const field of ["sanity", "gate", "sword", "queue"]) {
    const bad = structuredClone(start.state);
    if (field === "sanity") bad.players[0]!.sanity--;
    if (field === "gate") bad.activeGateIds = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "queue") bad.pendingLocationEncounter!.queue = [];
    const before = structuredClone(bad); let rolls = 0;
    const result = executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...ctx, rollDie: () => { rolls++; return 6; } });
    expect(result.ok).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  const choice = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const done = executeCommand(JSON.parse(JSON.stringify(choice.state)), "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});


it("renews Key's reroll but not Norman's Sanity ability on the Strength test", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, fail); if (!start.ok) throw new Error(start.error.code);
  const sanity = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, pass); if (!sanity.ok) throw new Error(sanity.error.code);
  const key = executeCommand(sanity.state, "host", { type: "RESOLVE_DECISION", decisionId: sanity.state.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, pass); if (!key.ok) throw new Error(key.error.code);
  const strength = executeCommand(key.state, "host", { type: "RESOLVE_DECISION", decisionId: key.state.pendingDecision!.id, selectedOptionIds: [] }, content, fail); if (!strength.ok) throw new Error(strength.error.code);
  expect(strength.state.activeTest!.skill).toBe("strength");
  expect(strength.state.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  expect(strength.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const done = executeCommand(strength.state, "host", { type: "RESOLVE_DECISION", decisionId: strength.state.pendingDecision!.id, selectedOptionIds: [] }, content, fail); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.health).toBe(state.players[0]!.health - 2);
  expect(done.state.players[0]!.delayed).toBe(true);
  expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});
it.each(["peer-trish", "missing-physical-clue"])("rejects %s before drawing or rolling", variant => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  if (variant === "peer-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  else { state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = []; }
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
