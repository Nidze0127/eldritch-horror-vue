import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("requires peer Trish consent before Norman rerolls with the Key in Great Hall 11", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const request = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, ctx);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  expect(request.state.activeTest!.dice).toEqual(start.state.activeTest!.dice);
});


function normanFixture() {
  const fixture = keyWorldFixture();
  fixture.state.players[0]!.investigatorId = "norman_withers";
  fixture.content.investigators = { ...fixture.content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(fixture.state, "spell_feed_the_mind_01");
  return fixture;
}

it.each(["allow", "decline"])("preserves physical Clue and Great Hall cost after peer %s", answer => {
 const { state, content } = normanFixture(); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"]; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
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
  (s: typeof state) => { s.players[0]!.sanity--; },
  (s: typeof state) => { s.privateState.investigatorAbilityUsage!.normanClueSubstitutions = [{ playerId: "host", investigatorId: "norman_withers", round: 1 }]; },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
 ]) { const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); let rolls = 0; expect(choose(changed, "host", [option], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before); }
 const rolled = good(choose(approved, "host", [option], success));
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const second = good(choose(rolled, "host", [], success));
 const done = good(choose(second, "host", [], success));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("uses Key on reroll then pays failed Great Hall cost with a physical Clue", () => {
 const { state, content } = normanFixture(); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"]; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const consent = good(choose(start, "host", ["trish-key:0:1"]));
 for (const mutate of [(s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.players[1]!.locationId = "rome"; }, (s: typeof state) => { delete s.privateState.silverKeyEncounter; }]) { const changed = structuredClone(consent); mutate(changed); const before = structuredClone(changed); expect(choose(changed, "guest", ["allow"]).ok).toBe(false); expect(changed).toEqual(before); }
 const approved = good(choose(consent, "guest", ["decline"])); const rolled = good(choose(approved, "host", ["silver-key-discount:0"]));
 const cost = good(choose(rolled, "host", []));
 expect(cost.pendingDecision!.optionIds).not.toContain("accept-silver-key");
 const done = good(choose(cost, "host", ["accept"])); expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0"); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("requests fresh peer consent on Great Hall's second test", () => {
 const { state, content } = normanFixture(); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"]; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue"); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 let nextId = 0; const ctx = { ...spellContext, createId: () => `decision-${nextId++}`, rollDie: () => 6 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; }; const choose = (s: typeof state, player: string, options: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const firstConsent = good(choose(first, "host", ["trish-clue:0:1"])); const firstApproved = good(choose(firstConsent, "guest", ["allow"])); const firstRolled = good(choose(firstApproved, "host", ["trish-clue:0:1"])); const second = good(choose(firstRolled, "host", []));
 const consent = good(choose(second, "host", ["trish-key:0:1"])); expect(consent.pendingDecision!.id).not.toBe(firstConsent.pendingDecision!.id); expect(consent.pendingDecision!.playerId).toBe("guest");
 const approved = good(choose(consent, "guest", ["allow"])); const rolled = good(choose(approved, "host", ["trish-key:0:1"])); const done = good(choose(rolled, "host", []));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it("retains Norman Sanity payment after declining peer consent", () => {
 const { state, content } = normanFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const consent = choose(start, "host", ["trish-key:0:1"]); const declined = choose(consent, "guest", ["decline"]);
 const rolled = choose(declined, "host", ["silver-key-discount:0"]);
 const cost = choose(rolled, "host", []); expect(cost.pendingDecision!.optionIds).toContain("accept-norman");
 const done = choose(cost, "host", ["accept-norman"]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["allow", "decline"])("pays Norman Sanity for peer %s reroll", answer => {
 const { state, content } = normanFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => good(executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const consent = choose(start, "host", ["trish-norman:0:1"]); const approved = choose(consent, "guest", [answer]);
 const rolled = choose(approved, "host", [answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0"], success);
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
 expect(rolled.privateState.tokenPoolById.clue_discard ?? []).toEqual([]);
 expect(rolled.pendingDecision!.optionIds.some(id => id.startsWith("norman-sanity:") || id.startsWith("trish-norman:"))).toBe(false);
});
it.each(["consent", "cost"])('rejects altered Norman state and Statue source at %s', stage => {
  const { state, content } = normanFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_11";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, player: string, options: string[], source = content) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, source, ctx);
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const consent = good(choose(start, "host", ["trish-key:0:1"]));
  const saved = stage === "consent" ? consent : good(choose(good(choose(good(choose(consent, "guest", ["decline"])), "host", ["silver-key-discount:0"])), "host", []));
  const player = stage === "consent" ? "guest" : "host", option = stage === "consent" ? "allow" : "accept-norman";
  for (const mutate of [
    (s: typeof state) => { s.players[0]!.sanity--; },
    (s: typeof state) => { s.privateState.investigatorAbilityUsage!.normanClueSubstitutions = [{ playerId: "host", investigatorId: "norman_withers", round: 1 }]; },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== statue); },
  ]) { const changed = structuredClone(saved); mutate(changed); const before = structuredClone(changed); expect(choose(changed, player, [option]).ok).toBe(false); expect(changed).toEqual(before); }
  const alteredContent = structuredClone(content); alteredContent.artifacts!.find(a => a.id === statue)!.engineEffects = [];
  const before = structuredClone(saved); expect(choose(saved, player, [option], alteredContent).ok).toBe(false); expect(saved).toEqual(before);
});
