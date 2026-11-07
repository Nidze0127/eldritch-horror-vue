import { baseGameInvestigators } from "../../content/src/investigators.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("lets Norman with peer Trish spend Sanity on a reroll and use the Key for Statue prevention on Yuggoth 13", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_13", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const rerolled = run(first, ["norman-sanity:0"]);
  expect(rerolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  const lore = run(rerolled, []);
  const reaction = run(lore, []);
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const done = run(reaction, [`${statue}:silver-key`]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});


it("requires peer Trish consent before a Sword, Statue and Key owner rerolls in Yuggoth 13", () => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const request = executeCommand(choice.state, "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, ctx);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  expect(request.state.activeTest!.dice).toEqual(choice.state.activeTest!.dice);
  expect(executeCommand(request.state, "host", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, ctx)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
});

it.each(["allow", "decline"])("preserves physical Clue and Yuggoth Gate after peer %s", answer => {
 const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"]; const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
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
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword && id !== statue); },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== statue); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
 ]) { const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); let rolls = 0; expect(choose(changed, "host", [option], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before); }
 const rolled = good(choose(approved, "host", [option], success));
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const second = good(choose(rolled, "host", [], success));
 const done = good(choose(second, "host", [], success));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("requests fresh peer consent on Yuggoth's second test", () => {
 const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"]; const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 let nextId = 0; const ctx = { ...spellContext, createId: () => `decision-${nextId++}`, rollDie: () => 6 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; }; const choose = (s: typeof state, player: string, options: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const firstConsent = good(choose(first, "host", ["trish-clue:0:1"])); const firstApproved = good(choose(firstConsent, "guest", ["allow"])); const firstRolled = good(choose(firstApproved, "host", ["trish-clue:0:1"])); const second = good(choose(firstRolled, "host", []));
 const consent = good(choose(second, "host", ["trish-key:0:1"])); expect(consent.pendingDecision!.id).not.toBe(firstConsent.pendingDecision!.id); expect(consent.pendingDecision!.playerId).toBe("guest");
 const approved = good(choose(consent, "guest", ["allow"])); const rolled = good(choose(approved, "host", ["trish-key:0:1"])); const done = good(choose(rolled, "host", []));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it.each(["allow", "decline"])("uses the Key discount after peer %s without spending a Clue", answer => {
 const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[]) => good(executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const consent = choose(start, "host", ["trish-key:0:1"]); const approved = choose(consent, "guest", [answer]);
 const rolled = choose(approved, "host", [answer === "allow" ? "trish-key:0:1" : "silver-key-discount:0"]);
 expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1); expect(rolled.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 const second = choose(rolled, "host", []); const reaction = choose(second, "host", []);
 expect(reaction.pendingDecision!.optionIds).toContain(statue); expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
 const done = choose(reaction, "host", ["skip"]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 3); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("pays Statue with the Key discount after a peer-approved physical Clue reroll", () => {
 const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_13";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[]) => good(executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const consent = choose(start, "host", ["trish-clue:0:1"]); const approved = choose(consent, "guest", ["allow"]); const rolled = choose(approved, "host", ["trish-clue:0:1"]);
 const lore = choose(rolled, "host", []); const reaction = choose(lore, "host", []); expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
 const done = choose(reaction, "host", [`${statue}:silver-key`]); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]); expect(done.privateState.silverKey!.discountUsedRound).toBe(1); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["allow", "decline"])("spends Norman Sanity only after peer %s and owner confirmation", answer => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.will = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_13";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail)); const consent = good(choose(start, "host", ["trish-norman:0:1"]));
 expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(consent.players[0]!.clues).toBe(state.players[0]!.clues); expect(consent.activeTest!.dice).toEqual(start.activeTest!.dice);
 const approved = good(choose(consent, "guest", [answer])); expect(approved.players[0]!.sanity).toBe(state.players[0]!.sanity);
 const rolled = good(choose(approved, "host", [answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0"], pass));
 expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.silverKey!.discountUsedRound).toBeUndefined();
 const second = good(choose(rolled, "host", [], pass)); const done = good(choose(second, "host", [], pass));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
