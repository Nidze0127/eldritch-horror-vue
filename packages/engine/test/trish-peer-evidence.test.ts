import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { trishWorldCheckpointValid } from "../src/trish-world-checkpoint.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["trish-clue", "trish-norman"])("requires the non-Key checkpoint when real %s consent survives stripped investigator provenance", mode => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  if (mode === "trish-norman") {
    state.players[0]!.investigatorId = "norman_withers";
    content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  }
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.clues = 1;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const context = { ...spellContext, rollDie: () => 1 };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const option = `${mode}:0:1`;
  if (mode === "trish-norman") {
    const altered = structuredClone(initial.state);
    delete altered.privateState.trishWorldEncounter;
    delete altered.pendingLocationEncounter!.trishWorldCheckpointRequired;
    altered.players[0]!.investigatorId = "mark_harrigan";
    altered.players[1]!.investigatorId = "mark_harrigan";
    altered.pendingDecision!.optionIds = [option];
    expect(trishWorldCheckpointValid(altered, content)).toBe(false);
  }
  const request = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: initial.state.pendingDecision!.id, selectedOptionIds: [option] }, content, context);
  if (!request.ok) throw new Error(request.error.code);
  expect(trishWorldCheckpointValid(request.state, content)).toBe(true);
  const approved = executeCommand(request.state, "guest", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, context);
  if (!approved.ok) throw new Error(approved.error.code);
  for (const [original, actor, selection, field] of [[request.state, "guest", "allow", "requested"], [approved.state, "host", option, "approved"]] as const) {
    const altered = structuredClone(original);
    delete altered.privateState.trishWorldEncounter;
    delete altered.pendingLocationEncounter!.trishWorldCheckpointRequired;
    altered.players[0]!.investigatorId = "mark_harrigan";
    altered.players[1]!.investigatorId = "mark_harrigan";
    altered.pendingDecision!.optionIds = altered.pendingDecision!.optionIds.filter(id => !id.startsWith("trish-clue:") && !id.startsWith("trish-norman:"));
    expect(altered.pendingLocationEncounter!.trishPeer![field]).toBe(option);
    expect(trishWorldCheckpointValid(altered, content)).toBe(false);
    const before = structuredClone(altered); let rolls = 0;
    expect(executeCommand(altered, actor, { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: [selection] }, content, { ...context, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(altered).toEqual(before); expect(rolls).toBe(0);
  }
  expect(executeCommand(approved.state, "host", { type: "RESOLVE_DECISION", decisionId: approved.state.pendingDecision!.id, selectedOptionIds: [option] }, content, context).ok).toBe(true);
});
