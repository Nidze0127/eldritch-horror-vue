import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { trishWorldCheckpointValid } from "../src/trish-world-checkpoint.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("requires checkpoint for Norman fallback after peer Trish declines", () => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const context = { ...spellContext, rollDie: () => 1 };
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, context); if (!start.ok) throw new Error(start.error.code);
 const request = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["trish-norman:0:1"] }, content, context); if (!request.ok) throw new Error(request.error.code);
 const declined = executeCommand(request.state, "guest", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["decline"] }, content, context); if (!declined.ok) throw new Error(declined.error.code);
 expect(declined.state.pendingLocationEncounter!.trishPeer!.approved).toBe("norman-sanity:0");
 expect(trishWorldCheckpointValid(declined.state, content)).toBe(true);
 const altered = structuredClone(declined.state); delete altered.privateState.trishWorldEncounter; delete altered.pendingLocationEncounter!.trishWorldCheckpointRequired;
 altered.players[0]!.investigatorId = "mark_harrigan"; altered.players[1]!.investigatorId = "mark_harrigan"; altered.pendingDecision!.optionIds = altered.pendingDecision!.optionIds.filter(id => !id.startsWith("trish-norman:"));
 expect(trishWorldCheckpointValid(altered, content)).toBe(false);
 const before = structuredClone(altered); let rolls = 0;
 const rejected = executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...context, rollDie: () => { rolls++; return 6; } });
 expect(rejected.ok).toBe(false); expect(altered).toEqual(before); expect(rolls).toBe(0);
 const continued = executeCommand(declined.state, "host", { type: "RESOLVE_DECISION", decisionId: declined.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, context);
 expect(continued.ok).toBe(true);
});

it("accepts an ordinary Norman reroll without peer Trish", () => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
 const context = { ...spellContext, rollDie: () => 1 };
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, context); if (!start.ok) throw new Error(start.error.code);
 expect(start.state.pendingDecision!.optionIds).toContain("norman-sanity:0");
 expect(trishWorldCheckpointValid(start.state, content)).toBe(true);
 expect(executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, context).ok).toBe(true);
});
