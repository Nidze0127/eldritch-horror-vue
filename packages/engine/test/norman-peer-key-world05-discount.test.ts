import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { holdSpell } from "./spell-fixtures.js";
import { spellContext } from "./spell-fixtures.js";

it.each([["allow", 0], ["decline", 0], ["allow", 1], ["decline", 1]] as const)("Norman uses Key discount after peer %s with %i Clues", (answer, clueCount) => {
 const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.influence = 2; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 content.investigators = { ...content.investigators, mark_harrigan: { ...content.investigators.mark_harrigan!, skills: { ...content.investigators.mark_harrigan!.skills, influence: 3 } } }; content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"]; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = clueCount; state.privateState.tokenPoolById["held_clues:host"] = clueCount ? ["clue-0"] : []; state.privateState.tokenPoolById.clues = clueCount ? [] : ["clue-0"];
 const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, selectedOptionIds: string[], ctx = fail) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const consent = good(choose(test, "host", ["trish-key:0:1"]));
 expect(consent.privateState.silverKey!.discountUsedRound).toBeUndefined(); expect(choose(consent, "host", [answer]).ok).toBe(false); expect(consent.privateState.tokenPoolById["held_clues:host"]).toEqual(clueCount ? ["clue-0"] : []); expect(consent.activeTest!.dice).toEqual(test.activeTest!.dice);
 const approved = good(choose(JSON.parse(JSON.stringify(consent)), "guest", [answer]));
 expect(approved.privateState.silverKey!.discountUsedRound).toBeUndefined(); expect(approved.privateState.tokenPoolById["held_clues:host"]).toEqual(clueCount ? ["clue-0"] : []); expect(approved.activeTest!.dice).toEqual(test.activeTest!.dice);
 const option = answer === "allow" ? "trish-key:0:1" : "silver-key-discount:0";
 for (const mutate of [
  (s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = clueCount ? [] : ["clue-0"]; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword && id !== "artifact_grotesque_statue"); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
 ]) { const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); let rolls = 0; expect(choose(changed, "host", [option], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before); }
 const rolled = good(choose(approved, "host", [option], success));
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.tokenPoolById["held_clues:host"]).toEqual(clueCount ? ["clue-0"] : []); expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1);
 const offer = good(choose(rolled, "host", [], success));
 const done = good(choose(offer, "host", ["skip"], success));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
