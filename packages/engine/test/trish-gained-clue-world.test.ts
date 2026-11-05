import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { sealGateBoxResult } from "../src/gate-box.js";
import { sealKeyEncounterResult } from "../src/silver-key-encounter.js";
import { spellContext } from "./spell-fixtures.js";

it("offers peer Trish consent after card 19 grants Clues to an empty-handed investigator", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "rome" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_19", ...deck.filter(id => id !== "encounter_other_world_19")];
  let rolls = 0, ids = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => ++rolls === 1 ? 6 : 1 };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const next = initial;
  if (!next.ok) throw new Error(next.error.code);
  expect(next.state.players[0]!.clues).toBe(2);
  expect(next.state.pendingDecision!.optionIds).toContain("trish-clue:0:1");
  const request = executeCommand(next.state, "host", { type: "RESOLVE_DECISION", decisionId: next.state.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, content, context);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  const allowed = executeCommand(JSON.parse(JSON.stringify(request.state)), "guest", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, context);
  if (!allowed.ok) throw new Error(allowed.error.code);
  const done = executeCommand(allowed.state, "host", { type: "RESOLVE_DECISION", decisionId: allowed.state.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...context, rollDie: () => 6 });
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.clues).toBe(1);
  const finish = executeCommand(done.state, "host", { type: "RESOLVE_DECISION", decisionId: done.state.pendingDecision!.id, selectedOptionIds: [] }, content, context);
  if (!finish.ok) throw new Error(finish.error.code);
  expect(finish.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.tokenPoolById.clue_discard).toHaveLength(1);
});






it("rejects ambiguous peer Trish identities before a Silver Key Other World draw", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  state.players.push({ ...structuredClone(state.players[1]!), id: "third" });
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(state).toEqual(before); expect(rolls).toBe(0);
});

it("rejects a restored Silver Key decision if another Trish appears", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state));
  restored.players.push({ ...structuredClone(restored.players[1]), id: "third" });
  const resealed = sealKeyEncounterResult(sealGateBoxResult({ ok: true, state: restored, events: [] }, content), content);
  expect(resealed.ok).toBe(true);
  const before = structuredClone(restored); let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING", message: "The bound Gate or Other World deck changed." } }); expect(restored).toEqual(before); expect(rolls).toBe(0);
});
