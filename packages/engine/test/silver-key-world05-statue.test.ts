import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

function fixture() {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_05", statue = "artifact_grotesque_statue";
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  return { state, content };
}
const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
it("delays for two physical Clues before closing the encountered Gate in The Past", () => {
  const { state, content } = fixture();
  const card = "encounter_other_world_05";
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(choice.activeGateIds).toEqual(["gate"]);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: choice.pendingDecision!.id, selectedOptionIds: ["accept"] };
  expect(executeCommand(choice, "guest", command, content, ctx).ok).toBe(false);
  const done = good(executeCommand(JSON.parse(JSON.stringify(choice)), "host", command, content, ctx));
  expect(done.players[0]!.delayed).toBe(true);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it("declines Delay and rejects tampered continuation before closing the Gate", () => {
  const { state, content } = fixture(); const ctx = { ...spellContext, rollDie: () => 6 };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: choice.pendingDecision!.id, selectedOptionIds: ["skip"] };
  for (const field of ["queue", "gate", "statue", "clue", "checkpoint"]) {
    const altered = structuredClone(choice);
    if (field === "queue") altered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "gate") altered.activeGateIds = [];
    if (field === "statue") altered.players[0]!.artifactIds = ["artifact_the_silver_key"];
    if (field === "clue") altered.privateState.tokenPoolById.clues = ["clue-0", "clue-0"];
    if (field === "checkpoint") altered.privateState.silverKeyEncounter = undefined;
    expect(executeCommand(altered, "host", command, content, ctx).ok).toBe(false);
  }
  const done = good(executeCommand(choice, "host", command, content, ctx));
  expect(done.players[0]!.delayed).toBeFalsy(); expect(done.players[0]!.clues).toBe(0);
  expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_05"]);
});
it.each([1, 6])("resolves Strength %i after failed Influence with correct defeat", die => {
  const { state, content } = fixture(); state.players[0]!.health = 6;
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const second = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }));
  const done = good(executeCommand(JSON.parse(JSON.stringify(second)), "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }));
  expect(done.players[0]!.health).toBe(die === 1 ? 0 : 6); expect(Boolean(done.pendingDefeat)).toBe(die === 1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_05"]);
});
it("rejects altered printed content before rolling", () => {
  const { state, content } = fixture();
  content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === "encounter_other_world_05" ? JSON.parse(JSON.stringify(c).replace('"amount":-6', '"amount":-5')) : c);
  let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(rolls).toBe(0);
});

it("closes the Gate without an offer when already Delayed", () => {
  const { state, content } = fixture(); state.players[0]!.delayed = true;
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const done = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.activeGateIds).toEqual([]); expect(done.players[0]!.clues).toBe(0);
  expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_05"]);
});
