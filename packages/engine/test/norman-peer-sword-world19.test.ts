import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { holdSpell } from "./spell-fixtures.js";
import { spellContext } from "./spell-fixtures.js";

it.each([["allow", "trish-clue:0:1"], ["decline", "trish-clue:0:1"], ["allow", "trish-key:0:1"]])("resolves peer Trish %s with %s after gaining Clues in City 19", (answer, payment) => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 const card = "encounter_other_world_19", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.artifactIds!.push(sword);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
 state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
 if (!start.ok) throw new Error(start.error.code);
 const lore = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 });
 if (!lore.ok) throw new Error(lore.error.code);
 expect(lore.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
 const consent = executeCommand(lore.state, "host", { type: "RESOLVE_DECISION", decisionId: lore.state.pendingDecision!.id, selectedOptionIds: [payment] }, content, spellContext);
 if (!consent.ok) throw new Error(consent.error.code);
 expect(consent.state.pendingDecision!.playerId).toBe("guest");
 expect(consent.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
 const command = { type: "RESOLVE_DECISION" as const, decisionId: consent.state.pendingDecision!.id, selectedOptionIds: [answer] };
 expect(executeCommand(consent.state, "host", command, content, spellContext).ok).toBe(false);
 for (const field of ["gate", "checkpoint", "peer", "queue"]) {
   const bad = structuredClone(consent.state);
   if (field === "gate") bad.activeGateIds = [];
   if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
   if (field === "peer") bad.players[1]!.locationId = "rome";
   if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
   const before = structuredClone(bad);
   expect(executeCommand(bad, "guest", command, content, spellContext).ok).toBe(false);
   expect(bad).toEqual(before);
 }
 const approval = executeCommand(consent.state, "guest", command, content, spellContext);
 if (!approval.ok) throw new Error(approval.error.code);
 expect(approval.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
 const reroll = executeCommand(approval.state, "host", { type: "RESOLVE_DECISION", decisionId: approval.state.pendingDecision!.id, selectedOptionIds: [answer === "allow" ? payment : "die-0"] }, content, { ...spellContext, rollDie: () => 6 });
 if (!reroll.ok) throw new Error(reroll.error.code);
 expect(reroll.state.activeTest!.dice[0]).toBe(6);
 expect(reroll.state.activeTest!.dice[1]).toBe(answer === "allow" ? 6 : 1);
 expect(reroll.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(payment.startsWith("trish-key") ? 2 : 1);
 expect(reroll.state.privateState.tokenPoolById.clue_discard ?? []).toHaveLength(payment.startsWith("trish-key") ? 0 : 1);
 expect(reroll.state.privateState.silverKey!.discountUsedRound).toBe(payment.startsWith("trish-key") ? 1 : undefined);
 const done = executeCommand(reroll.state, "host", { type: "RESOLVE_DECISION", decisionId: reroll.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext);
 if (!done.ok) throw new Error(done.error.code);
 expect(done.state.activeGateIds).toEqual([]);
 expect(done.state.privateState.deckOrderById.gates).toContain("gate");
 expect(done.state.otherWorldDiscardIds).toEqual([card]);
});



it.each([["allow", "trish-norman:0:1"], ["decline", "trish-norman:0:1"]])("resolves peer Trish %s with %s after gaining Clues in City 19", (answer, payment) => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 const card = "encounter_other_world_19", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.artifactIds!.push(sword);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
 state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
 if (!start.ok) throw new Error(start.error.code);
 const lore = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 });
 if (!lore.ok) throw new Error(lore.error.code);
 expect(lore.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
 const consent = executeCommand(lore.state, "host", { type: "RESOLVE_DECISION", decisionId: lore.state.pendingDecision!.id, selectedOptionIds: [payment] }, content, spellContext);
 if (!consent.ok) throw new Error(consent.error.code);
 expect(consent.state.pendingDecision!.playerId).toBe("guest");
 expect(consent.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
 const command = { type: "RESOLVE_DECISION" as const, decisionId: consent.state.pendingDecision!.id, selectedOptionIds: [answer] };
 expect(executeCommand(consent.state, "host", command, content, spellContext).ok).toBe(false);
 for (const field of ["gate", "checkpoint", "peer", "queue"]) {
   const bad = structuredClone(consent.state);
   if (field === "gate") bad.activeGateIds = [];
   if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
   if (field === "peer") bad.players[1]!.locationId = "rome";
   if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
   const before = structuredClone(bad);
   expect(executeCommand(bad, "guest", command, content, spellContext).ok).toBe(false);
   expect(bad).toEqual(before);
 }
 const approval = executeCommand(consent.state, "guest", command, content, spellContext);
 if (!approval.ok) throw new Error(approval.error.code);
 expect(approval.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
 const reroll = executeCommand(approval.state, "host", { type: "RESOLVE_DECISION", decisionId: approval.state.pendingDecision!.id, selectedOptionIds: [answer === "allow" ? payment : "norman-sanity:0"] }, content, { ...spellContext, rollDie: () => 6 });
 if (!reroll.ok) throw new Error(reroll.error.code);
 expect(reroll.state.activeTest!.dice[0]).toBe(6);
 expect(reroll.state.activeTest!.dice[1]).toBe(answer === "allow" ? 6 : 1);
 expect(reroll.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2); expect(reroll.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
 expect(reroll.state.privateState.tokenPoolById.clue_discard ?? []).toHaveLength(0);
 expect(reroll.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
 const done = executeCommand(reroll.state, "host", { type: "RESOLVE_DECISION", decisionId: reroll.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext);
 if (!done.ok) throw new Error(done.error.code);
 expect(done.state.activeGateIds).toEqual([]);
 expect(done.state.privateState.deckOrderById.gates).toContain("gate");
 expect(done.state.otherWorldDiscardIds).toEqual([card]);
});




it.each([true, false])("handles failed Influence with peer Trish and Statue=%s", hasStatue => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 const card = "encounter_other_world_19", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.artifactIds!.push(sword, ...(hasStatue ? [statue] : []));
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && (!hasStatue || id !== statue));
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (result: ReturnType<typeof executeCommand>) => { if (!result.ok) throw new Error(result.error.code); return result.state; };
 const choose = (s: typeof state, options: string[]) => good(executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const choice = choose(initial, []);
 const reaction = choose(choice, ["skip"]);
 const done = hasStatue ? choose(reaction, [`${statue}:silver-key`]) : reaction;
 expect(done.privateState.silverKey!.discountUsedRound).toBe(hasStatue ? 1 : undefined);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (hasStatue ? 0 : 1));
 expect(done.players[0]!.conditionIds).toContain("condition_paranoia_01");
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("preserves gained Clues and offers Statue after failed Lore with peer Trish", () => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 const card = "encounter_other_world_19", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, options: string[]) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => 1 }));
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const lore = choose(first, []); const reaction = choose(lore, []);
 expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
 const done = choose(reaction, [`${statue}:silver-key`]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
 expect(done.privateState.silverKey!.discountUsedRound).toBe(1); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
