import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend a physical Clue to reroll two dice and close the City 09 Gate", () => {
 const { state, content } = keyWorldFixture();
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_09";
 state.players[0]!.investigatorId = "trish_scarborough";
 content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, ids: string[]) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, success));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const rolled = choose(start, ["trish-clue:0:1"]);
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]); expect(rolled.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
 const second = choose(rolled, []); const done = choose(second, []);
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["gate", "clue", "sword", "statue", "checkpoint"])("rejects altered %s before a self Trish with Statue reroll", field => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_09";
 state.players[0]!.investigatorId = "trish_scarborough"; content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 }; const result = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!result.ok) throw new Error(result.error.code);
 const changed = structuredClone(result.state);
 if (field === "gate") changed.activeGateIds = [];
 if (field === "clue") changed.privateState.tokenPoolById["held_clues:host"] = [];
 if (field === "sword") changed.players[0]!.artifactIds = changed.players[0]!.artifactIds!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 if (field === "statue") changed.players[0]!.artifactIds = changed.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue");
 if (field === "checkpoint") delete changed.privateState.silverKeyEncounter;
 const before = structuredClone(changed); let rolls = 0;
 const attempt = executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...ctx, rollDie: () => { rolls++; return 6; } });
 expect(attempt.ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before);
});

function scenario() {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_09";
 state.players[0]!.investigatorId = "trish_scarborough"; content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 return { state, content, card, sword };
}
function good(r: ReturnType<typeof executeCommand>) { if (!r.ok) throw new Error(r.error.code); return r.state; }

it("uses the Key discount for a two-die reroll with zero Clues", () => {
 const { state, content } = scenario(); const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const rolled = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, success));
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]); expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1); expect(rolled.players[0]!.clues).toBe(0); expect(rolled.privateState.tokenPoolById.clue_discard ?? []).toEqual([]);
});

it.each(["accept-silver-key", "skip"])("resolves failed Will with %s", option => {
 const { state, content, card } = scenario(); const ctx = { ...spellContext, rollDie: () => 1 };
 const choose = (s: typeof state, ids: string[]) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const payment = choose(start, []); const done = choose(payment, [option]);
 expect(done.players[0]!.conditionIds?.includes("condition_hallucinations_01") ?? false).toBe(option === "skip"); expect(done.privateState.silverKey!.discountUsedRound).toBe(option === "skip" ? undefined : 1);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("loses two Health and leaves the Gate after failed Lore", () => {
 const { state, content, card } = scenario(); const success = { ...spellContext, rollDie: () => 6 }, fail = { ...spellContext, rollDie: () => 1 };
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, success));
 const second = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, fail));
 const done = good(executeCommand(second, "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, fail));
 expect(done.players[0]!.health).toBe(state.players[0]!.health - 2); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["statue", "duplicate-trish", "changed-tree"])("rejects unsupported %s before drawing", variant => {
 const { state, content, card } = scenario();
 if (variant === "statue") { state.players[0]!.artifactIds!.push("artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
 if (variant === "duplicate-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
 if (variant === "changed-tree") { content.otherWorldEncounters = structuredClone(content.otherWorldEncounters); content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] }; }
 const before = structuredClone(state); let rolls = 0; const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
 expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it("does not reuse the Key discount for City's cost after a failed discounted reroll", () => {
 const { state, content, card } = scenario(); const ctx = { ...spellContext, rollDie: () => 1 };
 const choose = (s: typeof state, ids: string[]) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const rolled = choose(start, ["trish-key:0:1"]);
 const paymentResult = executeCommand(rolled, "host", { type: "RESOLVE_DECISION", decisionId: rolled.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
 if (!paymentResult.ok) throw new Error(JSON.stringify(paymentResult.error)); const payment = paymentResult.state;
 expect(payment.pendingDecision).toBeUndefined();
 const done = payment; expect(done.players[0]!.conditionIds).toContain("condition_hallucinations_01");
 expect(done.privateState.silverKey!.discountUsedRound).toBe(1); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});



