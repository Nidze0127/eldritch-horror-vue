import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

const ctx = { ...spellContext, rollDie: () => 6 };
function setup() {
  const { state, content } = keyWorldFixture();
  const ids = ["artifact_grotesque_statue", "artifact_gate_box"];
  state.players[0]!.artifactIds!.push(...ids);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => !ids.includes(id));
  content.clues = ["a", "b", "c"].map(id => ({ id, locationId: "arkham" }));
  state.privateState.tokenPoolById.clues = ["a", "b", "c"];
  state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_05", ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== "encounter_other_world_05")];
  return { state, content };
}
function ok(result: CommandResult) { if (!result.ok) throw new Error(JSON.stringify(result.error)); return result.state; }
function choice() {
  const { state, content } = setup();
  const start = ok(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  expect(start.activeTest?.dicePool).toBe(2);
  const pending = ok(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  return { pending, content };
}
it("rejects changed Other World 05 content when resuming its saved choice", () => {
  const { pending, content } = choice();
  content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === "encounter_other_world_05" ? JSON.parse(JSON.stringify(c).replace('"amount":-6', '"amount":-5')) : c);
  const restored = JSON.parse(JSON.stringify(pending)) as typeof pending;
  const before = structuredClone(restored);
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, ctx);
  expect(result.ok).toBe(false);
  expect(restored).toEqual(before);
});
it("awards Gate Box closure Clue after the two Clues from The Past", () => {
  const { pending, content } = choice();
  const result = executeCommand(JSON.parse(JSON.stringify(pending)), "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, ctx);
  const done = ok(result);
  if (!result.ok) throw new Error("Expected successful decision");
  expect(result.events.filter(event => event.type === "CLUE_GAINED" || event.type === "GATE_CLOSED")).toMatchObject([
    { type: "CLUE_GAINED", amount: 2 }, { type: "GATE_CLOSED" }, { type: "CLUE_GAINED", amount: 1 },
  ]);
  expect(done.players[0]!.clues).toBe(3);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(3);
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toContain("gate");
});
