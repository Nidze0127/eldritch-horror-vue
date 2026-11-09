import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each(["artifact_the_silver_key", "artifact_sword_of_saint_jerome"])("lets Norman pay Sanity before discarding %s in Dreamlands", selected => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_21", key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); expect(first.pendingDecision!.optionIds).toContain("norman-sanity:0");
 const rolled = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, ctx)); expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
 const decline = (s: typeof state) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
 const offer = decline(decline(rolled));
 const command = { type: "RESOLVE_DECISION" as const, decisionId: offer.pendingDecision!.id, selectedOptionIds: [selected] };
 expect(executeCommand(offer, "guest", command, content, ctx).ok).toBe(false);
 for (const field of ["gate", "checkpoint", "sword", "supply", "queue"]) {
   const bad = structuredClone(offer);
   if (field === "gate") bad.activeGateIds = [];
   if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
   if (field === "sword") bad.players[0]!.artifactIds = [key];
   if (field === "supply") bad.privateState.deckOrderById.artifacts!.push(key);
   if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
   const before = structuredClone(bad); let rolls = 0;
   expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
   expect(bad).toEqual(before); expect(rolls).toBe(0);
 }
 const done = good(executeCommand(offer, "host", { type: "RESOLVE_DECISION", decisionId: offer.pendingDecision!.id, selectedOptionIds: [selected] }, content, ctx));
 expect(done.players[0]!.artifactIds).toEqual([key, sword].filter(id => id !== selected)); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toContain(card); expect([...done.privateState.deckOrderById.artifacts!, ...done.artifactDiscardIds!].filter(id => id === selected)).toHaveLength(1); expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it.each(["accept", "skip"])("resolves Norman reroll to Lore success with %s", choice => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_21", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const rolled = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, pass));
 expect(rolled.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
 const offer = good(executeCommand(rolled, "host", { type: "RESOLVE_DECISION", decisionId: rolled.pendingDecision!.id, selectedOptionIds: [] }, content, fail));
 const done = good(executeCommand(JSON.parse(JSON.stringify(offer)), "host", { type: "RESOLVE_DECISION", decisionId: offer.pendingDecision!.id, selectedOptionIds: [choice] }, content, fail));
 expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0", "clue-1"]); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
 expect(done.players[0]!.health).toBe(state.players[0]!.health - (choice === "accept" ? 1 : 0)); expect(Boolean(done.players[0]!.delayed)).toBe(choice === "skip"); expect(done.activeGateIds).toEqual(choice === "accept" ? [] : ["gate"]);
});

it("rejects Norman with Statue and Sword before drawing", () => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_21", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 const before = structuredClone(state); let rolls = 0;
 expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
 expect(state).toEqual(before); expect(rolls).toBe(0);
});
