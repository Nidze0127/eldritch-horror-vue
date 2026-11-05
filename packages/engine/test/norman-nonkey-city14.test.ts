import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Norman without the Key pay the City of the Great Race cost with Sanity", () => {
  const { state, content } = keyWorldFixture();
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain("accept-norman");
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(paid.state.activeGateIds).not.toContain("gate");
  expect(paid.state.otherWorldDiscardIds).toContain(id);
});

it.each(["skip", "accept"])("offers Norman's reroll after %s without consuming his ability", selected => {
  const { state, content } = keyWorldFixture(); const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[0]!.clues = 1; content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext); if (!start.ok) throw new Error(start.error.code);
  const result = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [selected] }, content, { ...spellContext, rollDie: () => 1 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.pendingDecision!.optionIds).toContain("norman-sanity:0");
});

it("does not offer a second Sanity substitution after paying the printed cost", () => {
  const { state, content } = keyWorldFixture(); const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[0]!.clues = 1; content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext); if (!start.ok) throw new Error(start.error.code);
  const result = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, { ...spellContext, rollDie: () => 1 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.pendingDecision!.optionIds).toContain("die-0");
  expect(result.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
});

it("rejects changed Gate, Clues, Sanity or content before a restored payment", () => {
  const { state, content } = keyWorldFixture();
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!start.ok) throw new Error(start.error.code);
  for (const mutate of [
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { s.players[0]!.sanity--; },
    (s: typeof state) => { s.privateState.tokenPoolById.clues = ["fake"]; },
    (s: typeof state) => { delete s.privateState.trishWorldEncounter; delete s.pendingLocationEncounter!.trishWorldCheckpointRequired; },
  ]) {
    const changed = JSON.parse(JSON.stringify(start.state)) as typeof state; mutate(changed);
    const before = structuredClone(changed); let rolls = 0;
    const result = executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
    expect(result.ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(0);
  }
  const altered = structuredClone(content);
  altered.otherWorldEncounters!.find(card => card.id === id)!.sections.initial = { kind: "effects", effects: [] };
  expect(executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, altered, spellContext).ok).toBe(false);
});

it("offers physical payment and decline, and never spends Norman's last Sanity", () => {
  const { state, content } = keyWorldFixture(); const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[0]!.sanity = 1; state.players[0]!.clues = 1; content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext); if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toEqual(["accept", "skip"]);
  const paid = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.clues).toBe(0); expect(paid.state.privateState.tokenPoolById.clue_discard).toContain("clue-0"); expect(paid.state.players[0]!.sanity).toBe(1);
  const declined = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!declined.ok) throw new Error(declined.error.code);
  expect(declined.state.players[0]!.clues).toBe(1); expect(declined.state.players[0]!.sanity).toBe(1);
});
