import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
const card = "encounter_other_world_21", key = "artifact_the_silver_key";
function fixture() {
  const { state, content } = keyWorldFixture();
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  return { state, content };
}
it("rejects invalid Artifact supply before Dreamlands draw even without a holder", () => {
  const { state, content } = fixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push(key, key);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
it("retries Dreamlands mandatory discard atomically after recycle fails", () => {
  const { state, content } = fixture();
  state.artifactDiscardIds = [...state.privateState.deckOrderById.artifacts!];
  state.privateState.deckOrderById.artifacts = [];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const decline = (s: typeof state) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 });
  const observation = decline(initial.state); if (!observation.ok) throw new Error(observation.error.code);
  const offer = decline(observation.state); if (!offer.ok) throw new Error(offer.error.code);
  const before = structuredClone(offer.state);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: offer.state.pendingDecision!.id, selectedOptionIds: [key] };
  const failed = executeCommand(offer.state, "host", command, content, { ...spellContext, shuffle: () => { throw new Error("shuffle failed"); } });
  expect(failed.ok).toBe(false); expect(offer.state).toEqual(before);
  const result = executeCommand(offer.state, "host", command, content, spellContext);
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.privateState.deckOrderById.artifacts).toContain(key);
  expect(result.state.artifactDiscardIds).toEqual([]);
  expect(result.state.activeGateIds).toEqual(["gate"]);
  expect(result.state.otherWorldDiscardIds).toEqual([card]);
});
