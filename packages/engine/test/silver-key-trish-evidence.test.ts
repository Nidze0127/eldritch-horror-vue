import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyEncounterCheckpointValid } from "../src/silver-key-encounter.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("requires the Key checkpoint when a Trish-Key reroll remains after source removal", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!result.ok) throw new Error(result.error.code);
  const restored = structuredClone(result.state);
  expect(restored.pendingDecision!.optionIds).toContain("trish-key:0:1");
  restored.pendingDecision!.optionIds = ["trish-key:0:1"];
  restored.players[0]!.artifactIds = [];
  restored.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete restored.privateState.silverKey;
  delete restored.privateState.silverKeyEncounter;
  delete restored.pendingLocationEncounter!.silverKeyCheckpointRequired;
  expect(keyEncounterCheckpointValid(restored, content)).toBe(false);
});

it("requires the checkpoint when peer consent retains a Trish-Key request", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const consent = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, ctx);
  if (!consent.ok) throw new Error(consent.error.code);
  const restored = structuredClone(consent.state);
  restored.players[0]!.artifactIds = [];
  restored.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete restored.privateState.silverKey;
  delete restored.privateState.silverKeyEncounter;
  delete restored.pendingLocationEncounter!.silverKeyCheckpointRequired;
  expect(restored.pendingLocationEncounter!.trishPeer!.requested).toBe("trish-key:0:1");
  expect(keyEncounterCheckpointValid(restored, content)).toBe(false);
  const approved = executeCommand(consent.state, "guest", { type: "RESOLVE_DECISION", decisionId: consent.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, ctx);
  if (!approved.ok) throw new Error(approved.error.code);
  const resumed = structuredClone(approved.state);
  expect(resumed.pendingLocationEncounter!.trishPeer!.approved).toBe("trish-key:0:1");
  resumed.pendingDecision!.optionIds = [];
  resumed.players[0]!.artifactIds = [];
  resumed.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete resumed.privateState.silverKey;
  delete resumed.privateState.silverKeyEncounter;
  delete resumed.pendingLocationEncounter!.silverKeyCheckpointRequired;
  expect(keyEncounterCheckpointValid(resumed, content)).toBe(false);
});

it("allows a genuine non-Key Trish encounter through the Key checkpoint guard", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.pendingDecision!.optionIds).toContain("trish-clue:0:1");
  expect(keyEncounterCheckpointValid(result.state, content)).toBe(true);
});
