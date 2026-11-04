import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects a non-Key Other World test when Trish can enhance a physical Clue reroll", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const before = structuredClone(state);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(state).toEqual(before);
  expect(rolls).toBe(0);
});

it("rejects a restored reroll if Trish is now present without spending the Clue", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.players[1]!.locationId = state.players[0]!.locationId;
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state));
  restored.players[1].investigatorId = "trish_scarborough";
  expect(restored.pendingDecision.optionIds).toContain("die-0");
  const before = structuredClone(restored);
  let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["die-0"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(restored).toEqual(before);
  expect(rolls).toBe(0);
});

it("rejects before drawing even without Clues because later effects may grant them", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 })).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
});





it("rejects card 14 before an optional payment can strand Trish's test", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_14", ...deck.filter(id => id !== "encounter_other_world_14")];
  const before = structuredClone(state);
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(state).toEqual(before);
});

it.each(["self", "away", "defeated"])("handles %s Trish at the draw boundary", variant => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  if (variant === "self") state.players[0]!.investigatorId = "trish_scarborough";
  else {
    state.players[1]!.investigatorId = "trish_scarborough";
    state.players[1]!.locationId = variant === "away" ? "london" : "arkham";
    if (variant === "defeated") state.players[1]!.defeated = true;
  }
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  expect(result.ok).toBe(variant !== "self");
});

it("fails closed on a restored optional decision that reaches a Trish test", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.players[1]!.locationId = "arkham";
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_14", ...deck.filter(id => id !== "encounter_other_world_14")];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state));
  restored.players[1].investigatorId = "trish_scarborough";
  const before = structuredClone(restored);
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["skip"] }, content, spellContext);
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(restored).toEqual(before);
});
