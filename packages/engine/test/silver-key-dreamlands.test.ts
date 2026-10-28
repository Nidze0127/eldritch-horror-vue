import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("offers the Silver Key for the Dreamlands mandatory Item discard after failed Observation", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_21", key = "artifact_the_silver_key";
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const decline = (s: typeof state) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 });
  const observation = decline(initial.state);
  if (!observation.ok) throw new Error(observation.error.code);
  const offer = decline(observation.state);
  if (!offer.ok) throw new Error(offer.error.code);
  expect(offer.state.pendingDecision?.optionIds).toEqual([key]);
  const restored = JSON.parse(JSON.stringify(offer.state));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: restored.pendingDecision.id, selectedOptionIds: [key] };
  expect(executeCommand(restored, "guest", command, content, spellContext).ok).toBe(false);
  const result = executeCommand(restored, "host", command, content, spellContext);
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.artifactIds).toEqual([]);
  expect(result.state.artifactDiscardIds).toContain(key);
  expect(result.state.activeGateIds).toEqual(["gate"]);
  expect(result.state.otherWorldDiscardIds).toEqual([card]);
});

it("rejects altered Dreamlands content before drawing or rolling", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_21";
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const rule = content.otherWorldEncounters.find(c => c.id === card)!;
  rule.sections.initial = { kind: "effects", effects: [{ kind: "discard", target: "item" }] };
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
