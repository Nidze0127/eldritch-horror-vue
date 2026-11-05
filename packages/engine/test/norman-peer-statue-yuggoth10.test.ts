import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("requires peer Trish consent before a Sword and Key owner rerolls in Yuggoth 10", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  state.players[0]!.skillImprovements.influence = 2;
  holdSpell(state, "spell_feed_the_mind_01");
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_10";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const request = executeCommand(choice.state, "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, ctx);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  expect(executeCommand(request.state, "host", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, ctx)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
});


it.each(["allow", "decline"])("preserves physical Clue and Yuggoth cost after peer %s", answer => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.influence = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_10";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, selectedOptionIds: string[], ctx = fail) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const consent = good(choose(test, "host", ["trish-clue:0:1"]));
 const approved = good(choose(JSON.parse(JSON.stringify(consent)), "guest", [answer]));
 const option = answer === "allow" ? "trish-clue:0:1" : "die-0";
 for (const mutate of [
  (s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
 ]) { const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); expect(choose(changed, "host", [option]).ok).toBe(false); expect(changed).toEqual(before); }
 const rolled = good(choose(approved, "host", [option], success));
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const second = good(choose(rolled, "host", [], success));
 const done = good(choose(second, "host", [], success));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["accept-norman", "accept-silver-key", "skip"])("resolves Yuggoth failure cost via %s with peer Trish", mode => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_10";
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.influence = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const consent = good(choose(start, "host", ["trish-norman:0:1"]));
 const approved = good(choose(consent, "guest", ["decline"]));
 // Declining still commits the first die payment, so use a fresh fixture below when testing Norman's cost.
 if (mode === "accept-norman") {
   const untouched = good(choose(start, "host", []));
   const done = good(choose(untouched, "host", [mode]));
   expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
 } else {
   const rolled = good(choose(approved, "host", ["norman-sanity:0"]));
   const cost = good(choose(rolled, "host", []));
   let done = good(choose(cost, "host", [mode]));
   if (mode === "skip") done = good(choose(done, "host", ["skip"]));
   expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (mode === "skip" ? 3 : 1)); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
 }
});


it.each(["trish-key", "trish-norman"])("handles %s with peer consent and failed Lore", payment => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_10";
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.influence = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue"); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail)); const consent = good(choose(start, "host", [`${payment}:0:1`]));
 for (const answer of ["allow", "decline"]) {
   const approved = good(choose(consent, "guest", [answer])); const option = answer === "allow" ? `${payment}:0:1` : payment === "trish-key" ? "silver-key-discount:0" : "norman-sanity:0";
   const rolled = good(choose(approved, "host", [option], pass)); const lore = good(choose(rolled, "host", [], fail)); const reaction = good(choose(lore, "host", [], fail)); const done = good(choose(reaction, "host", [payment === "trish-norman" && answer === "allow" ? "artifact_grotesque_statue:silver-key" : "skip"], fail));
   expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
   expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (payment === "trish-norman" ? (answer === "allow" ? 1 : 2) : 1));
 }
});


it.each(["influence", "lore"])("protects Norman's failed %s loss after a Sanity reroll", branch => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_10", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, branch === "lore" ? success : fail));
  const rolled = good(choose(first, ["norman-sanity:0"], branch === "lore" ? success : fail));
  const next = good(choose(rolled, [], fail));
  const reaction = branch === "lore" ? good(choose(next, [])) : good(choose(next, ["skip"]));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:norman`);
  for (const field of ["gate", "clue", "sword", "statue", "checkpoint", "sanity"]) {
    const altered = structuredClone(reaction);
    if (field === "gate") altered.activeGateIds = [];
    if (field === "clue") altered.players[0]!.clues++;
    if (field === "sword" || field === "statue") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== (field === "sword" ? sword : statue));
    if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
    if (field === "sanity") altered.players[0]!.sanity--;
    const before = structuredClone(altered); expect(executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, fail).ok).toBe(false); expect(altered).toEqual(before);
  }
  expect(executeCommand(reaction, "guest", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, fail).ok).toBe(false);
  const done = good(choose(reaction, [`${statue}:silver-key`]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("pays Statue with Norman Sanity after refusing the Clue cost", () => {
  const branch = "influence";
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_10", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, branch === "lore" ? success : fail));
  const rolled = first;
  const next = good(choose(rolled, [], fail));
  const reaction = branch === "lore" ? good(choose(next, [])) : good(choose(next, ["skip"]));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:norman`);
  for (const field of ["gate", "clue", "sword", "statue", "checkpoint", "sanity"]) {
    const altered = structuredClone(reaction);
    if (field === "gate") altered.activeGateIds = [];
    if (field === "clue") altered.players[0]!.clues++;
    if (field === "sword" || field === "statue") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== (field === "sword" ? sword : statue));
    if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
    if (field === "sanity") altered.players[0]!.sanity--;
    const before = structuredClone(altered); expect(executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, fail).ok).toBe(false); expect(altered).toEqual(before);
  }
  expect(executeCommand(reaction, "guest", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, fail).ok).toBe(false);
  const done = good(choose(reaction, [`${statue}:norman`]));
  expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
