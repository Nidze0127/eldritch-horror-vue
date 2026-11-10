import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult, type GameState } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

const sword = "artifact_sword_of_saint_jerome";
function fixture() {
  const f = keyWorldFixture();
  f.state.players[0]!.artifactIds!.push(sword);
  f.state.privateState.deckOrderById.artifacts = f.state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  f.content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  f.state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  return f;
}
function good(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code); return r.state; }
const ctx = { ...spellContext, rollDie: () => 6 };
it("carries the combat-only Sword through both tests and closes the original Gate", () => {
  const { state, content } = fixture();
  const run = (s: GameState) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  const will = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const observation = good(run(will));
  expect(observation.activeGateIds).toEqual([]);
  expect(observation.privateState.deckOrderById.gates).toContain("gate");
  const done = good(run(observation));
  expect(done.players[0]!.clues).toBe(2);
  expect(done.players[0]!.artifactIds).toContain(sword);
  expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_02"]);
});
it.each(["sword", "gate", "clues"])("rejects changed %s before a restored choice", field => {
  const { state, content } = fixture();
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  if (field === "sword") pending.players[0]!.artifactIds = pending.players[0]!.artifactIds!.filter(id => id !== sword);
  if (field === "gate") pending.activeGateIds = [];
  if (field === "clues") pending.privateState.tokenPoolById.clues = [];
  const before = structuredClone(pending); let rolls = 0;
  const result = executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [] }, content, { ...ctx, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(pending).toEqual(before);
});
it.each(["duplicate", "definition", "tree", "other card"])("rejects unsupported %s before drawing", field => {
  const { state, content } = fixture();
  if (field === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (field === "definition") content.artifacts = content.artifacts!.map(c => c.id === sword ? { ...c, engineEffects: [] } : c);
  if (field === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === "encounter_other_world_02" ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  if (field === "other card") state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_12", ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== "encounter_other_world_12")];
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...ctx, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each(["without Key", "peer Sword"])("keeps %s guarded", field => {
  const { state, content } = fixture();
  if (field === "without Key") {
    state.players[0]!.artifactIds = [sword];
    state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  } else {
    state.players[0]!.artifactIds = ["artifact_the_silver_key"];
    state.players[1]!.artifactIds = [sword];
    state.players[1]!.locationId = state.players[0]!.locationId;
  }
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...ctx, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
