import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each([[], ["die-0"]])("rejects corrupt physical Clues before resuming card 14 with %j", selection => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(card => card !== id)];
  content.clues = [{ id: "held", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["held"];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const declined = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: initial.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, { ...spellContext, rollDie: () => 1 });
  if (!declined.ok) throw new Error(declined.error.code);
  const restored = JSON.parse(JSON.stringify(declined.state)) as typeof declined.state;
  restored.privateState.tokenPoolById.clues!.push("held");
  const before = structuredClone(restored);
  let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: selection }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
  expect(restored).toEqual(before);
  expect(rolls).toBe(0);
});


it("allows an empty absent held-Clue zone during a valid restored test", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(card => card !== id)];
  content.clues = [{ id: "held", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["held"];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const declined = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: initial.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, { ...spellContext, rollDie: () => 1 });
  if (!declined.ok) throw new Error(declined.error.code);
  const restored = JSON.parse(JSON.stringify(declined.state)) as typeof declined.state;
  restored.players[0]!.clues = 0;
  delete restored.privateState.tokenPoolById["held_clues:host"];
  restored.privateState.tokenPoolById.clues = ["held"];
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext);
  expect(result.ok).toBe(true);
});
