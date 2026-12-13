import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("closes Yuggoth's Gate with Silver Key and Sword after two ordinary successful tests", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!first.ok) throw new Error(first.error.code);
  expect(first.state.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.will);
  const second = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!second.ok) throw new Error(second.error.code);
  const done = executeCommand(second.state, "host", { type: "RESOLVE_DECISION", decisionId: second.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each([[6, 1, 0, true], [1, 6, 0, false], [1, 1, 3, false]] as const)("resolves Yuggoth branches %i/%i", (firstDie, secondDie, loss, delayed) => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => firstDie });
  if (!first.ok) throw new Error(first.error.code);
  const next = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => secondDie });
  if (!next.ok) throw new Error(next.error.code);
  const restored = JSON.parse(JSON.stringify(next.state));
  let done = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: [] }, content, spellContext);
  if (!done.ok) throw new Error(done.error.code);
  if (delayed) done = executeCommand(done.state, "host", { type: "RESOLVE_DECISION", decisionId: done.state.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, spellContext);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - loss);
  expect(!!done.state.players[0]!.delayed).toBe(delayed);
  expect(done.state.activeGateIds).toEqual(loss || delayed ? ["gate"] : []);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["sword", "gate", "checkpoint", "card", "owner"])("rejects altered %s before consuming a reroll", field => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!first.ok) throw new Error(first.error.code);
  const altered = JSON.parse(JSON.stringify(first.state)) as typeof state;
  if (field === "sword") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== sword);
  if (field === "gate") altered.activeGateIds = [];
  if (field === "card") altered.pendingLocationEncounter!.cardId = "encounter_other_world_02";
  if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
  const before = structuredClone(altered); let rolls = 0;
  const result = executeCommand(altered, field === "owner" ? "guest" : "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(altered).toEqual(before); expect(rolls).toBe(0);
});

it.each(["silver-key-reroll:0", "die-0"])("resolves the %s reroll and preserves the physical Clue ledger", option => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!first.ok) throw new Error(first.error.code);
  expect(first.state.pendingDecision!.optionIds).toContain(option);
  const result = executeCommand(JSON.parse(JSON.stringify(first.state)), "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [option] }, content, { ...spellContext, rollDie: () => 6 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.clues).toBe(option === "die-0" ? 0 : 1);
  expect(result.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "die-0" ? ["clue-0"] : []);
  expect(result.state.activeTest!.dice[0]).toBe(6);
  expect(result.events).toEqual(expect.arrayContaining([expect.objectContaining({ type: "TEST_DIE_REROLLED", dieIndex: 0, result: 6 })]));
});

it.each(["peer-artifact", "tree", "duplicate-sword"])("rejects unsupported %s before draw or RNG", variant => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  if (variant === "peer-artifact") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = [statue]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
  if (variant === "duplicate-sword") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toBe(variant === "duplicate-sword" ? "ENCOUNTER_CONTENT_MISSING" : "ENCOUNTER_UNSUPPORTED"); expect(state).toEqual(before); expect(rolls).toBe(0);
});

it.each(["trish", "peer-artifact"])("allows remote %s without applying the same-space guard", variant => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  expect(state.players[1]!.locationId).not.toBe(state.players[0]!.locationId);
  if (variant === "trish") state.players[1]!.investigatorId = "trish_scarborough";
  else { state.players[1]!.artifactIds = [statue]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  expect(result.ok).toBe(true);
});
