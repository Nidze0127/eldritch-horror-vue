import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("lets Norman use Key discount and Sanity reroll with Sword on Yuggoth 15", () => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_15", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext); if (!start.ok) throw new Error(start.error.code);
 const paid = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, { ...spellContext, rollDie: () => 1 }); if (!paid.ok) throw new Error(paid.error.code);
 expect(paid.state.pendingDecision!.optionIds).toContain("norman-sanity:0"); expect(paid.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]); expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(1);
 const rolled = executeCommand(JSON.parse(JSON.stringify(paid.state)), "host", { type: "RESOLVE_DECISION", decisionId: paid.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...spellContext, rollDie: () => 6 }); if (!rolled.ok) throw new Error(rolled.error.code);
 expect(rolled.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
 const done = executeCommand(rolled.state, "host", { type: "RESOLVE_DECISION", decisionId: rolled.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext); if (!done.ok) throw new Error(done.error.code);
 expect(done.state.activeGateIds).toEqual([]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["accept-norman", "skip"])("preserves payment and branch semantics for %s", option => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_15", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 const ctx = { ...spellContext, rollDie: () => 1 }; const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
 const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: [option] };
 expect(executeCommand(start.state, "guest", command, content, ctx).ok).toBe(false);
 for (const field of ["gate", "clue", "sword", "seal"]) { const bad = structuredClone(start.state); if (field === "gate") bad.activeGateIds = []; if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = []; if (field === "sword") bad.players[0]!.artifactIds = ["artifact_the_silver_key"]; if (field === "seal") delete bad.privateState.silverKeyEncounter; const before = structuredClone(bad); let rolls = 0; expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0); }
 const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", command, content, ctx); if (!paid.ok) throw new Error(paid.error.code);
 expect(paid.state.players[0]!.sanity).toBe(state.players[0]!.sanity - (option === "accept-norman" ? 1 : 0)); expect(paid.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]); expect(paid.state.privateState.silverKey!.discountUsedRound).toBeUndefined(); expect(paid.state.activeTest!.skill).toBe(option === "skip" ? "will" : "lore"); if (option === "accept-norman") { expect(paid.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0"); expect(paid.state.pendingDecision!.optionIds).toContain("silver-key-reroll:0"); }
 const done = executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: paid.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!done.ok) throw new Error(done.error.code);
 expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]); if (option === "skip") expect(done.state.players[0]!.health).toBe(state.players[0]!.health - 1); else expect(done.state.players[0]!.conditionIds).toContain("condition_hallucinations_01"); expect(executeCommand(done.state, "host", command, content, ctx).ok).toBe(false);
});
