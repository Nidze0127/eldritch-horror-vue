import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("pays the physical Clue in City 14 while carrying Sword and closes the encountered Gate", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById.clues = [];
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const paid = executeCommand(JSON.parse(JSON.stringify(choice.state)), "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, ctx);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  expect(paid.state.activeTest!.skill).toBe("will");
  const done = executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: paid.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["statue", "gate box", "norman", "peer trish"])("keeps unverified %s combination guarded", field => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  if (field === "statue" || field === "gate box") {
    const id = field === "statue" ? "artifact_grotesque_statue" : "artifact_gate_box";
    state.players[0]!.artifactIds!.push(id);
    state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(value => value !== id);
  }
  if (field === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (field === "peer trish") {
    state.players[1]!.investigatorId = "trish_scarborough";
    state.players[1]!.locationId = state.players[0]!.locationId;
  }
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each(["accept-silver-key", "skip"])("applies the printed failure after %s exactly once", option => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const test = executeCommand(choice.state, "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx);
  if (!test.ok) throw new Error(test.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: test.state.pendingDecision!.id, selectedOptionIds: [] };
  const done = executeCommand(JSON.parse(JSON.stringify(test.state)), "host", command, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.health).toBe(state.players[0]!.health - (option === "skip" ? 1 : 0));
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done.state, "host", command, content, ctx).ok).toBe(false);
});

it.each(["definition", "tree", "duplicate"])("rejects a changed %s before drawing", field => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  if (field === "definition") content.artifacts = content.artifacts!.map(c => c.id === sword ? { ...c, engineEffects: [] } : c);
  if (field === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  if (field === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each(["accept-silver-key", "skip"])("resolves %s without a Sword bonus", option => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: choice.state.pendingDecision!.id, selectedOptionIds: [option] };
  expect(executeCommand(choice.state, "guest", command, content, ctx).ok).toBe(false);
  const test = executeCommand(JSON.parse(JSON.stringify(choice.state)), "host", command, content, ctx);
  if (!test.ok) throw new Error(test.error.code);
  const skill = option === "skip" ? "strength" : "will";
  expect(test.state.activeTest!.skill).toBe(skill);
  expect(test.state.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills[skill]);
  expect(test.state.privateState.silverKey!.discountUsedRound).toBe(option === "skip" ? undefined : 1);
  const done = executeCommand(test.state, "host", { type: "RESOLVE_DECISION", decisionId: test.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["gate", "clues", "sword", "checkpoint"])("rejects altered %s at the payment checkpoint", field => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!choice.ok) throw new Error(choice.error.code);
  const altered = structuredClone(choice.state);
  if (field === "gate") altered.activeGateIds = [];
  if (field === "clues") altered.players[0]!.clues++;
  if (field === "sword") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== sword);
  if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
  const before = structuredClone(altered);
  const result = executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, spellContext);
  expect(result.ok).toBe(false);
  expect(altered).toEqual(before);
});
