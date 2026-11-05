import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

function fixture() {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[0]!.clues = 1;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  return { state, content };
}

it("allows Trish without the Key to spend a physical Clue to reroll two Other World dice", () => {
  const { state, content } = fixture();
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state));
  expect(restored.pendingDecision.optionIds).toContain("trish-clue:0:1");
  let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...spellContext, rollDie: () => ++rolls <= 2 ? 6 : 1 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.events.filter(event => event.type === "TEST_DIE_REROLLED").map(event => event.type === "TEST_DIE_REROLLED" && event.result)).toEqual([6, 6]);
  expect(result.state.players[0]!.clues).toBe(0);
  expect(result.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(result.state.activeGateIds).toEqual([]);
  expect(result.state.privateState.deckOrderById.gates).toEqual(["gate"]);
  expect(result.state.otherWorldDiscardIds).toEqual(["encounter_other_world_02"]);
});

it.each(["gate", "clue", "test", "content", "checkpoint"])("rejects changed %s after restoration before RNG", field => {
  const { state, content } = fixture();
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state)) as typeof state;
  if (field === "gate") restored.activeGateIds = [];
  if (field === "clue") restored.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "test") restored.activeTest!.dice[0] = 6;
  if (field === "content") { content.investigators = structuredClone(content.investigators); content.investigators.trish_scarborough!.skills.will++; }
  if (field === "checkpoint") delete restored.privateState.trishWorldEncounter;
  const before = structuredClone(restored); let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING" } });
  expect(restored).toEqual(before); expect(rolls).toBe(0);
});

it("rolls back the transaction if the second reroll fails", () => {
  const { state, content } = fixture();
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const before = structuredClone(initial.state); let rolls = 0, rolledBack = false;
  const result = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: initial.state.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...spellContext, rollDie: () => { if (++rolls === 2) throw new Error("exhausted"); return 6; }, checkpoint: () => ({ commit: () => {}, rollback: () => { rolledBack = true; } }) });
  expect(result).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
  expect(rolledBack).toBe(true); expect(initial.state).toEqual(before);
});

it("rejects removal of the marker, checkpoint and pair options", () => {
  const { state, content } = fixture();
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = structuredClone(initial.state);
  delete restored.pendingLocationEncounter!.trishWorldCheckpointRequired;
  delete restored.privateState.trishWorldEncounter;
  restored.pendingDecision!.optionIds = restored.pendingDecision!.optionIds.filter(id => !id.startsWith("trish-clue:"));
  const before = structuredClone(restored); let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING" } });
  expect(restored).toEqual(before); expect(rolls).toBe(0);
});

it.each(["one die", "optional"])("rejects removed provenance at a %s decision", variant => {
  const { state, content } = fixture();
  if (variant === "one die") { content.investigators = structuredClone(content.investigators); content.investigators.trish_scarborough!.skills.will = 1; }
  else {
    const deck = state.privateState.deckOrderById["encounter:other_world"]!;
    state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_14", ...deck.filter(id => id !== "encounter_other_world_14")];
  }
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = structuredClone(initial.state);
  expect(restored.pendingDecision).toBeDefined();
  delete restored.pendingLocationEncounter!.trishWorldCheckpointRequired;
  delete restored.privateState.trishWorldEncounter;
  const before = structuredClone(restored); let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: variant === "optional" ? ["skip"] : [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING" } });
  expect(restored).toEqual(before); expect(rolls).toBe(0);
});
