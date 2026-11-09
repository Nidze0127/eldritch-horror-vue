import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["artifact_the_silver_key", "artifact_sword_of_saint_jerome", "artifact_grotesque_statue"])("Trish pays for two dice and discards %s after Dreamlands failure", selected => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_21", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.investigatorId = "trish_scarborough"; content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 state.players[0]!.skillImprovements.lore = 1; state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 let die = 1; const ctx = { ...spellContext, rollDie: () => die }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, ids: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 expect(first.pendingDecision!.optionIds).toContain("trish-key:0:1");
 die = 2; const rolled = choose(first, ["trish-key:0:1"]); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([2, 2]); expect(rolled.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]); expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1); die = 1;
 const observation = choose(rolled, []); expect(observation.activeTest!.skill).toBe("observation"); expect(observation.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
 expect(observation.pendingDecision!.optionIds).toContain("trish-clue:0:1"); const secondRoll = choose(observation, ["trish-clue:0:1"]); expect(secondRoll.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]); const offer = choose(secondRoll, []); const command = { type: "RESOLVE_DECISION" as const, decisionId: offer.pendingDecision!.id, selectedOptionIds: [selected] };
 expect(executeCommand(offer, "guest", command, content, ctx).ok).toBe(false);
 for (const field of ["gate", "checkpoint", "sword", "statue", "queue"]) { const bad = structuredClone(offer); if (field === "gate") bad.activeGateIds = []; if (field === "checkpoint") delete bad.privateState.silverKeyEncounter; if (field === "sword") bad.players[0]!.artifactIds = ["artifact_the_silver_key"]; if (field === "statue") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] }); const before = structuredClone(bad); expect(executeCommand(bad, "host", command, content, ctx).ok).toBe(false); expect(bad).toEqual(before); }
 const done = good(executeCommand(offer, "host", command, content, ctx)); expect(done.pendingLocationEncounter).toBeUndefined(); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]); expect([...done.privateState.deckOrderById.artifacts!, ...done.artifactDiscardIds!].filter(id => id === selected)).toHaveLength(1);
});

it.each(["accept", "skip"])("Trish succeeds in Lore and chooses %s", choice => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_21", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.skillImprovements.lore = 1; content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; }; const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const rolled = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, pass)); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
 const offer = good(executeCommand(rolled, "host", { type: "RESOLVE_DECISION", decisionId: rolled.pendingDecision!.id, selectedOptionIds: [] }, content, fail));
 const done = good(executeCommand(offer, "host", { type: "RESOLVE_DECISION", decisionId: offer.pendingDecision!.id, selectedOptionIds: [choice] }, content, fail));
 expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0", "clue-1"]); expect(done.players[0]!.health).toBe(state.players[0]!.health - (choice === "accept" ? 1 : 0)); expect(Boolean(done.players[0]!.delayed)).toBe(choice === "skip"); expect(done.activeGateIds).toEqual(choice === "accept" ? [] : ["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it.each(["peer", "tree", "duplicate", "duplicate-statue"])("rejects unsupported %s before rolling", scenario => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_21", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 if (scenario === "peer") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
 if (scenario === "tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
 if (scenario === "duplicate-statue") state.privateState.deckOrderById.artifacts!.push(statue);
 if (scenario === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
 const before = structuredClone(state); let rolls = 0; expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
