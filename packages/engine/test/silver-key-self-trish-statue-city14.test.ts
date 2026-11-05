import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("prevents City 14 Sanity loss with Statue while Sword is held", () => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const run = (s: typeof state, option: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option }, content, ctx);
 const choice = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const test = good(run(choice, ["skip"]));
 const reaction = good(run(test, []));
 expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
 const done = good(run(reaction, [`${statue}:silver-key`]));
 expect(done.players[0]!.health).toBe(state.players[0]!.health - 1);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
 expect(done.activeGateIds).toEqual(["gate"]);
 expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["gate", "clue", "statue", "sword", "checkpoint"])("rejects %s tampering at the reaction", field => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const reaction = good(run(good(run(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)), ["skip"])), []));
 if (field === "gate") reaction.activeGateIds = [];
 if (field === "clue") reaction.players[0]!.clues++;
 if (field === "statue" || field === "sword") reaction.players[0]!.artifactIds = reaction.players[0]!.artifactIds!.filter(id => id !== (field === "statue" ? statue : sword));
 if (field === "checkpoint") delete reaction.privateState.silverKeyEncounter;
 const before = structuredClone(reaction);
 expect(run(reaction, [`${statue}:silver-key`]).ok).toBe(false); expect(reaction).toEqual(before);
});

it.each(["paid", "skip"])("handles %s Statue reaction with a physical Clue", selection => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1;
 state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const reaction = good(run(good(run(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)), ["skip"])), []));
 const command = { type: "RESOLVE_DECISION" as const, decisionId: reaction.pendingDecision!.id, selectedOptionIds: [selection === "paid" ? statue : "skip"] };
 const done = good(executeCommand(reaction, "host", command, content, ctx));
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (selection === "skip" ? 1 : 0));
 expect(done.players[0]!.clues).toBe(selection === "paid" ? 0 : 1);
 if (selection === "paid") expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it("spends a physical Clue for Statue after the Key discount paid the encounter cost", () => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const reaction = good(run(good(run(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)), ["accept-silver-key"])), []));
 expect(reaction.pendingDecision!.optionIds).toContain(statue);
 expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
 const done = good(run(reaction, [statue]));
 expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
 expect(done.activeGateIds).toEqual(["gate"]);
});

it("closes and returns the encountered Gate on success with all three Artifacts", () => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 const ctx = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const test = good(run(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)), ["skip"]));
 const done = good(run(test, []));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toEqual(["gate"]);
 expect(done.otherWorldDiscardIds).toEqual([card]);
});


it("keeps Statue payment available after Trish spends a physical Clue on two failed dice", () => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const test = good(run(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)), ["skip"]));
 expect(test.pendingDecision!.optionIds).toContain("trish-clue:0:1");
 const rerolled = good(run(test, ["trish-clue:0:1"]));
 expect(rerolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const reaction = good(run(rerolled, []));
 expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
 const done = good(run(reaction, [`${statue}:silver-key`]));
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
 expect(done.activeGateIds).toEqual(["gate"]);
});

it("continues to reject a peer Trish with the holder's Statue", () => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
 state.players[0]!.artifactIds!.push(sword, statue);
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 const before = structuredClone(state); let rolls = 0;
 expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
 expect(state).toEqual(before); expect(rolls).toBe(0);
});
