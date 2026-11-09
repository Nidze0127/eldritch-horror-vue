import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each(["allow", "decline"])("resolves peer Trish consent %s after discounted Yuggoth payment", answer => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_15", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const test = good(choose(start, "host", ["accept-silver-key"])); const consent = good(choose(test, "host", ["trish-clue:0:1"]));
 expect(consent.pendingDecision!.playerId).toBe("guest"); expect(choose(consent, "host", ["allow"]).ok).toBe(false);
 for (const field of ["gate", "clue", "peer", "checkpoint", "sword"]) {
  const changed = structuredClone(consent);
  if (field === "gate") changed.activeGateIds = [];
  if (field === "clue") changed.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "peer") changed.players[1]!.locationId = "rome";
  if (field === "checkpoint") delete changed.privateState.silverKeyEncounter;
  if (field === "sword") changed.players[0]!.artifactIds = changed.players[0]!.artifactIds!.filter(id => id !== sword);
  const before = structuredClone(changed); let rolls = 0;
  expect(choose(changed, "guest", ["allow"], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(changed).toEqual(before); expect(rolls).toBe(0);
 }
 const approved = good(choose(JSON.parse(JSON.stringify(consent)), "guest", [answer])); const rolled = good(choose(approved, "host", [answer === "allow" ? "trish-clue:0:1" : "die-0"], success)); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]); const done = good(choose(rolled, "host", [], success));
 expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0"); expect(done.players[0]!.clues).toBe(0);
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it.each(["accept", "skip"])("resolves peer Trish Yuggoth initial choice %s", option => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_15", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 const ctx = { ...spellContext, rollDie: () => 6 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const test = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx));
 expect(test.activeTest!.skill).toBe(option === "accept" ? "lore" : "will"); expect(test.players[0]!.clues).toBe(option === "accept" ? 0 : 1);
 const done = good(executeCommand(test, "host", { type: "RESOLVE_DECISION", decisionId: test.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
 expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
