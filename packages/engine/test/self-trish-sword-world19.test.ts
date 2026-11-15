import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["trish-clue:0:1", "trish-key:0:1"])("lets self Trish use %s after gaining Clues in City 19", payment => {
 const { state, content } = keyWorldFixture();
 const card = "encounter_other_world_19", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.artifactIds!.push(sword);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.skillImprovements.lore = 2;
 content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
 state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
 if (!start.ok) throw new Error(start.error.code);
 const lore = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 });
 if (!lore.ok) throw new Error(lore.error.code);
 expect(lore.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
 const cmd = { type: "RESOLVE_DECISION" as const, decisionId: lore.state.pendingDecision!.id, selectedOptionIds: [payment] };
 for (const field of ["gate", "checkpoint", "clue", "sword", "queue"]) {
   const bad = structuredClone(lore.state);
   if (field === "gate") bad.activeGateIds = [];
   if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
   if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
   if (field === "sword") bad.privateState.deckOrderById.artifacts!.push(sword);
   if (field === "queue") bad.pendingLocationEncounter!.queue = [];
   const before = structuredClone(bad); let rolls = 0;
   expect(executeCommand(bad, "host", cmd, content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
   expect(bad).toEqual(before); expect(rolls).toBe(0);
 }
 expect(executeCommand(lore.state, "guest", cmd, content, spellContext).ok).toBe(false);
 const reroll = executeCommand(JSON.parse(JSON.stringify(lore.state)), "host", { type: "RESOLVE_DECISION", decisionId: lore.state.pendingDecision!.id, selectedOptionIds: [payment] }, content, { ...spellContext, rollDie: () => 6 });
 if (!reroll.ok) throw new Error(reroll.error.code);
 expect(reroll.state.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
 expect(reroll.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(payment.startsWith("trish-key") ? 2 : 1);
 expect(reroll.state.privateState.tokenPoolById.clue_discard ?? []).toHaveLength(payment.startsWith("trish-key") ? 0 : 1);
 expect(reroll.state.privateState.silverKey!.discountUsedRound).toBe(payment.startsWith("trish-key") ? 1 : undefined);
 const done = executeCommand(reroll.state, "host", { type: "RESOLVE_DECISION", decisionId: reroll.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext);
 if (!done.ok) throw new Error(done.error.code);
 expect(done.state.activeGateIds).toEqual([]);
 expect(done.state.privateState.deckOrderById.gates).toContain("gate");
 expect(done.state.otherWorldDiscardIds).toEqual([card]);
});


it.each([true, false])("handles failed Influence with self Trish and Statue=%s", hasStatue => {
 const { state, content } = keyWorldFixture();
 const card = "encounter_other_world_19", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.artifactIds!.push(sword, ...(hasStatue ? [statue] : []));
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && (!hasStatue || id !== statue));
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[0]!.investigatorId = "trish_scarborough"; content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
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


it("preserves gained Clues and offers Statue after failed Lore with self Trish", () => {
 const { state, content } = keyWorldFixture();
 const card = "encounter_other_world_19", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[0]!.investigatorId = "trish_scarborough"; content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, options: string[]) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => 1 }));
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const lore = choose(first, []); expect(lore.activeTest!.dice).toHaveLength(1); const reaction = choose(lore, []);
 expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
 const done = choose(reaction, [`${statue}:silver-key`]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
 expect(done.privateState.silverKey!.discountUsedRound).toBe(1); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
