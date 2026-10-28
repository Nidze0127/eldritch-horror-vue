import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

const key = "artifact_the_silver_key", card = "encounter_other_world_18";
function offer(options: { emptyDeck?: boolean; box?: boolean } = {}) {
  const { state, content } = keyWorldFixture();
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
  if (options.box) {
    state.players[0]!.artifactIds!.push("artifact_gate_box");
    state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_gate_box");
    content.clues = [{ id: "clue", locationId: "arkham" }];
    state.privateState.tokenPoolById.clues = ["clue"];
  }
  if (options.emptyDeck) {
    state.artifactDiscardIds = [...state.privateState.deckOrderById.artifacts!];
    state.privateState.deckOrderById.artifacts = [];
  }
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const failed = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext);
  if (!failed.ok) throw new Error(failed.error.code);
  return { state: failed.state, content };
}
function command(state: ReturnType<typeof offer>["state"], selected: string) {
  return { type: "RESOLVE_DECISION" as const, decisionId: state.pendingDecision!.id, selectedOptionIds: [selected] };
}
it("offers the Silver Key as an Item possession and closes the original Gate exactly once", () => {
  const { state, content } = offer();
  expect(state.pendingDecision?.optionIds).toEqual([key, "skip"]);
  const restored = JSON.parse(JSON.stringify(state));
  const pay = command(restored, key);
  expect(executeCommand(restored, "guest", pay, content, spellContext).ok).toBe(false);
  const paid = executeCommand(restored, "host", pay, content, spellContext);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.artifactIds).toEqual([]);
  expect(paid.state.artifactDiscardIds).toContain(key);
  expect(paid.state.activeGateIds).toEqual([]);
  expect(paid.state.privateState.deckOrderById.gates).toEqual(["gate"]);
  expect(paid.state.otherWorldDiscardIds).toEqual([card]);
  expect(paid.events.filter(event => event.type === "GATE_CLOSED")).toHaveLength(1);
  expect(executeCommand(paid.state, "host", pay, content, spellContext).ok).toBe(false);
});
it("rejects a failed Artifact recycle atomically and allows retry", () => {
  const { state, content } = offer({ emptyDeck: true });
  const before = structuredClone(state), pay = command(state, key);
  const failed = executeCommand(state, "host", pay, content, { ...spellContext, shuffle: () => { throw new Error("shuffle failed"); } });
  expect(failed.ok).toBe(false); expect(state).toEqual(before);
  const paid = executeCommand(state, "host", pay, content, spellContext);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.privateState.deckOrderById.artifacts).toContain(key);
  expect(paid.state.artifactDiscardIds).toEqual([]);
});
it.each([key, "artifact_gate_box"])("discards %s before resolving Gate Box closure", selected => {
  const { state, content } = offer({ box: true });
  const result = executeCommand(state, "host", command(state, selected), content, spellContext);
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.clues).toBe(selected === key ? 1 : 0);
  expect(result.state.activeGateIds).toEqual([]);
});
it("rejects an inconsistent Artifact supply before drawing card 18 or rolling", () => {
  const { state, content } = keyWorldFixture();
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  state.players[0]!.artifactIds = [];
  content.artifacts = content.artifacts!.filter(item => item.id !== "artifact_gate_box");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_gate_box");
  state.privateState.deckOrderById.artifacts!.push(key, key);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
