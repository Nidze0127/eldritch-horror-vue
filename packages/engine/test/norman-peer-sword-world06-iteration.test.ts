import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { holdSpell } from "./spell-fixtures.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["allow", "decline"])("preserves physical Clue and The Past Gate with Statue after peer %s", answer => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = {...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")!}; holdSpell(state, "spell_feed_the_mind_01");
 content.investigators = { ...content.investigators, mark_harrigan: { ...content.investigators.mark_harrigan!, skills: { ...content.investigators.mark_harrigan!.skills, lore: 3 } } }; content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"]; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, selectedOptionIds: string[], ctx = fail) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const consent = good(choose(test, "host", ["trish-clue:0:1"]));
 expect(consent.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]); expect(consent.activeTest!.dice).toEqual(test.activeTest!.dice);
 const approved = good(choose(JSON.parse(JSON.stringify(consent)), "guest", [answer]));
 expect(approved.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]); expect(approved.activeTest!.dice).toEqual(test.activeTest!.dice);
 const option = answer === "allow" ? "trish-clue:0:1" : "die-0";
 for (const mutate of [
  (s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword && id !== "artifact_grotesque_statue"); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
 ]) { const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); let rolls = 0; expect(choose(changed, "host", [option], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before); }
 const rolled = good(choose(approved, "host", [option], success));
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const offer = good(choose(rolled, "host", [], success));
 const done = good(choose(offer, "host", ["accept"], success));
 expect(done.players[0]!.delayed).toBe(true); expect(done.privateState.spells!.heldByPlayer.host).toHaveLength(2); expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["allow", "decline"])("spends Norman Sanity only after peer %s and owner confirmation", answer => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.lore = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail)); const consent = good(choose(start, "host", ["trish-norman:0:1"]));
 expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(consent.players[0]!.clues).toBe(state.players[0]!.clues); expect(consent.activeTest!.dice).toEqual(start.activeTest!.dice);
 const approved = good(choose(consent, "guest", [answer])); expect(approved.players[0]!.sanity).toBe(state.players[0]!.sanity);
 const option = answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0";
 for (const mutate of [
  (s: typeof state) => { s.activeGateIds = []; },
  (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
  (s: typeof state) => { s.players[0]!.sanity--; },
  (s: typeof state) => { s.privateState.silverKey!.discountUsedRound = s.turnNumber; },
  (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = ["forged-clue"]; },
  (s: typeof state) => { s.pendingLocationEncounter!.queue = []; },
 ]) {
  const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); let rolls = 0;
  expect(choose(changed, "host", [option], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(changed).toEqual(before);
 }
 const rolled = good(choose(approved, "host", [option], pass));
 expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.silverKey!.discountUsedRound).toBeUndefined();
 const second = good(choose(rolled, "host", [], pass)); expect(second.activeGateIds).toEqual([]); const done = good(choose(second, "host", ["accept"], pass)); expect(done.privateState.spells!.heldByPlayer.host).toHaveLength(2);
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("spends a physical Clue on Statue after peer Trish uses the Key discount", () => {
 const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.lore = 2; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); const card = "encounter_other_world_06", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, actor: string, options: string[], ctx = fail) => good(executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const request = choose(start, "host", ["trish-key:0:1"]); const consent = choose(request, "guest", ["allow"]);
 const rerolled = choose(consent, "host", ["trish-key:0:1"], fail); const will = choose(rerolled, "host", []);
 const reaction = choose(will, "host", []); expect(reaction.pendingDecision!.optionIds).not.toContain("artifact_grotesque_statue:silver-key");
 const done = choose(reaction, "host", [statue]); expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it.each([false, true])("keeps the Gate after failed Lore and Will success=%s without Statue", willSucceeds => {
 const {state, content} = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers";
 content.investigators = {...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")!}; holdSpell(state, "spell_feed_the_mind_01");
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 const fail = {...spellContext, rollDie: () => 1}, pass = {...spellContext, rollDie: () => 6};
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, ctx = fail) => good(executeCommand(s, "host", {type:"RESOLVE_DECISION", decisionId:s.pendingDecision!.id, selectedOptionIds:[]}, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail)); const will = choose(start, willSucceeds ? pass : fail); expect(will.activeTest!.skill).toBe("will");
 const done = choose(will); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (willSucceeds ? 0 : 3)); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
