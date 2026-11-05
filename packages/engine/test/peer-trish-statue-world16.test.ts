import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("requires peer Trish consent while the Key owner also holds Statue", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const test = choice;
  if (!test.ok) throw new Error(test.error.code);
  const request = executeCommand(test.state, "host", { type: "RESOLVE_DECISION", decisionId: test.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, ctx);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  expect(executeCommand(request.state, "host", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, ctx)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
});


it.each(["allow", "decline"])("preserves physical Clue and Great Hall 16 continuation after peer %s", answer => {
 const { state, content } = keyWorldFixture(); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"]; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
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
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
 ]) { const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); let rolls = 0; expect(choose(changed, "host", [option], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before); }
 const rolled = good(choose(approved, "host", [option], success));
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const second = good(choose(rolled, "host", [], success));
 const done = good(choose(second, "host", [], success));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it("requests fresh consent on Lore and allows Statue to prevent the resulting loss", () => {
 const {state, content} = keyWorldFixture();
 const card = "encounter_other_world_16", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{id:"clue-0", locationId:"arkham"}, {id:"clue-1", locationId:"rome"}]; state.players[0]!.clues = 2; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0", "clue-1"];
 let id = 0; const ctx = (die: number) => ({...spellContext, createId: () => `fresh-${id++}`, rollDie: () => die});
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], die: number) => good(executeCommand(JSON.parse(JSON.stringify(s)), player, {type:"RESOLVE_DECISION", decisionId:s.pendingDecision!.id, selectedOptionIds:options}, content, ctx(die)));
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx(6)));
 const consent = choose(first, "host", ["trish-clue:0:1"], 6);
 const approved = choose(consent, "guest", ["allow"], 6);
 const rolled = choose(approved, "host", ["trish-clue:0:1"], 6);
 const lore = choose(rolled, "host", [], 1);
 const secondConsent = choose(lore, "host", ["trish-key:0:1"], 1);
 expect(secondConsent.pendingDecision!.playerId).toBe("guest"); expect(secondConsent.pendingDecision!.id).not.toBe(consent.pendingDecision!.id);
 const secondApproved = choose(secondConsent, "guest", ["decline"], 1);
 const reaction = choose(choose(secondApproved, "host", ["silver-key-discount:0"], 1), "host", [], 1);
 expect(reaction.pendingDecision!.optionIds).toContain(statue);
 const done = choose(reaction, "host", [statue], 1);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
