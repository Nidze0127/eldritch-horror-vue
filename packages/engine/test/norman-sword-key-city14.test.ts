import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
it("lets Norman pay with Sanity while carrying Sword and Key", () => {
  const { state, content } = keyWorldFixture();
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  const sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.clues = 0;
  state.privateState.tokenPoolById["held_clues:host"] = [];
  const initialSanity = state.players[0]!.sanity;
  const pending = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  expect(pending.ok).toBe(true);
  if (!pending.ok) return;
  expect(pending.state.pendingDecision!.optionIds).toContain("accept-norman");
  const restored = JSON.parse(JSON.stringify(pending.state));
  const paid = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["accept-norman"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!paid.ok) throw new Error(JSON.stringify(paid.error));
  if (!paid.ok) return;
  expect(paid.events).toContainEqual({ type: "SANITY_SPENT_FOR_CLUE_PAYMENT", playerId: "host", amount: 1 });
  expect(paid.state.players[0]!.sanity).toBe(initialSanity - 1);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(paid.state.activeTest!.skill).toBe("will");
  const done = executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: paid.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.otherWorldDiscardIds).toEqual([id]);
});




function fixture() {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  return { state, content };
}
it.each(["skip", "accept-silver-key"])("offers Norman reroll after %s without Sword combat bonus", option => {
  const { state, content } = fixture(); const ctx = { ...spellContext, rollDie: () => 1 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const test = executeCommand(JSON.parse(JSON.stringify(choice.state)), "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx);
  if (!test.ok) throw new Error(test.error.code);
  const skill = option === "skip" ? "strength" : "will";
  expect(test.state.activeTest!.dicePool).toBe(content.investigators.norman_withers!.skills[skill]);
  expect(test.state.pendingDecision!.optionIds).toContain("norman-sanity:0");
  const reroll = executeCommand(test.state, "host", { type: "RESOLVE_DECISION", decisionId: test.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, ctx);
  if (!reroll.ok) throw new Error(reroll.error.code);
  expect(reroll.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(reroll.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
});
it.each(["gate", "clues", "sword", "checkpoint", "sanity"])("rejects restored %s alteration before payment", field => {
  const { state, content } = fixture();
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!choice.ok) throw new Error(choice.error.code);
  const altered = JSON.parse(JSON.stringify(choice.state));
  if (field === "gate") altered.activeGateIds = [];
  if (field === "clues") altered.players[0].clues++;
  if (field === "sword") altered.players[0].artifactIds = altered.players[0].artifactIds.filter((id: string) => id !== "artifact_sword_of_saint_jerome");
  if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
  if (field === "sanity") altered.players[0].sanity--;
  const before = structuredClone(altered); let rolls = 0;
  const result = executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision.id, selectedOptionIds: ["accept-norman"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(altered).toEqual(before);
});
it("keeps Norman with Statue and Sword guarded", () => {
  const { state, content } = fixture(); const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(state).toEqual(before);
});
it.each(["used", "last sanity"])("does not offer unavailable Norman payment with %s", boundary => {
  const { state, content } = fixture();
  if (boundary === "last sanity") state.players[0]!.sanity = 1;
  else { state.privateState.investigatorAbilityUsageVersion = 1; state.privateState.investigatorAbilityUsage = { schemaVersion: 1, normanClueSubstitutions: [{ playerId: "host", investigatorId: "norman_withers", round: 1 }] }; }
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!choice.ok) throw new Error(choice.error.code);
  expect(choice.state.pendingDecision!.optionIds).not.toContain("accept-norman");
});

it("supports canonical Norman carrying his starting Feed the Mind Spell", () => {
  const { state, content } = fixture();
  const norman = baseGameInvestigators.find(investigator => investigator.id === "norman_withers")!;
  content.investigators = { ...content.investigators, norman_withers: norman };
  holdSpell(state, "spell_feed_the_mind_01");
  const ctx = { ...spellContext, rollDie: () => 6 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const test = executeCommand(choice.state, "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, ctx);
  if (!test.ok) throw new Error(test.error.code);
  expect(test.state.activeTest!.dicePool).toBe(norman.skills.strength);
  const done = executeCommand(test.state, "host", { type: "RESOLVE_DECISION", decisionId: test.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.spells!.heldByPlayer.host).toContain("spell_feed_the_mind_01");
});