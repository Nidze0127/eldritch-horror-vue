import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each([false, true])("requires peer consent and closes the Gate with Statue=%s", withStatue => {
 const {state, content} = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 if (withStatue) { const statue = "artifact_grotesque_statue"; state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 let successRoll = 4; const fail = {...spellContext, rollDie: () => 1}, success = {...spellContext, rollDie: () => ++successRoll};
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, actor: string, selectedOptionIds: string[], ctx = fail) => executeCommand(s, actor, {type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds}, content, ctx);
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const request = good(choose(test, "host", ["trish-clue:0:1"])); expect(request.pendingDecision!.playerId).toBe("guest"); expect(request.players[0]!.clues).toBe(1);
 expect(choose(request, "host", ["allow"]).ok).toBe(false);
 const approved = good(choose(JSON.parse(JSON.stringify(request)), "guest", ["allow"]));
 const rolled = good(choose(approved, "host", ["trish-clue:0:1"], success)); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([5, 6]); expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const reward = good(choose(rolled, "host", [], success)); const done = good(choose(reward, "host", ["skip"], success));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it("preserves ordered fallback and rejects altered checkpoint or sources after peer refusal", () => {
 const {state, content} = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const ctx = {...spellContext, rollDie: () => 1}; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, actor: string, selectedOptionIds: string[]) => executeCommand(s, actor, {type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds}, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const request = good(choose(start, "host", ["trish-key:1:0"])); const declined = good(choose(request, "guest", ["decline"]));
 expect(declined.pendingDecision!.optionIds).toEqual(["silver-key-discount:1"]);
 for (const mutate of [(s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.players[1]!.locationId = "rome"; }, (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); }, (s: typeof state) => { delete s.privateState.silverKeyEncounter; }]) {
  const changed = structuredClone(declined); mutate(changed); const before = structuredClone(changed); let rolls = 0;
  const result = executeCommand(changed, "host", {type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: ["silver-key-discount:1"]}, content, {...ctx, rollDie: () => { rolls++; return 1; }});
  expect(result.ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(0);
 }
 const rolled = good(choose(declined, "host", ["silver-key-discount:1"])); expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1);
 const influence = good(choose(rolled, "host", [])); const done = good(choose(influence, "host", []));
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.doom).toBe(9); expect(done.otherWorldDiscardIds).toContain(card);
});
