import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { spellContext } from "./spell-fixtures.js";
it("requires peer Trish consent before a Sword, Statue and Key owner rerolls in The Future 08", () => {
  const { state, content } = keyWorldFixture(); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_08";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.assets = baseGameAssets; state.players[1]!.assetIds = ["asset_45_automatic"];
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

it.each(["allow", "decline"])("preserves physical Clue and The Future after peer %s", answer => {
 const { state, content } = keyWorldFixture(); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"]; const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_08";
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


it("requests fresh peer consent on The Future's second test", () => {
 const { state, content } = keyWorldFixture(); content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"]; const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_08";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 let nextId = 0; const ctx = { ...spellContext, createId: () => `decision-${nextId++}`, rollDie: () => 6 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; }; const choose = (s: typeof state, player: string, options: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const firstConsent = good(choose(first, "host", ["trish-clue:0:1"])); const firstApproved = good(choose(firstConsent, "guest", ["allow"])); const firstRolled = good(choose(firstApproved, "host", ["trish-clue:0:1"])); const second = good(choose(firstRolled, "host", []));
 const consent = good(choose(second, "host", ["trish-key:0:1"])); expect(consent.pendingDecision!.id).not.toBe(firstConsent.pendingDecision!.id); expect(consent.pendingDecision!.playerId).toBe("guest");
 const approved = good(choose(consent, "guest", ["allow"])); const rolled = good(choose(approved, "host", ["trish-key:0:1"])); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]); expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1); expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0"); expect(rolled.pendingDecision!.optionIds).not.toContain("trish-key:0:1"); const done = good(choose(rolled, "host", []));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it("resolves failed Will and Strength with peer consent and physical Amnesia", () => {
 const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_08";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; }; const choose = (s: typeof state, player: string, options: string[]) => good(executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const consent = choose(start, "host", ["trish-key:0:1"]); const approved = choose(consent, "guest", ["allow"]); const rolled = choose(approved, "host", ["trish-key:0:1"]); const second = choose(rolled, "host", []); const done = choose(second, "host", []);
 expect(done.players[0]!.conditionIds).toContain("condition_amnesia_01"); expect(done.activeGateIds).toContain("gate"); expect(done.otherWorldDiscardIds!.filter(id => id === card)).toHaveLength(1);
});

it("applies Health loss with peer Trish without offering Statue's Sanity prevention", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_08", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;


  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const success = { ...spellContext, rollDie: () => 6 }, fail = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, success); if (!start.ok) throw new Error(start.error.code);
  const second = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, fail); if (!second.ok) throw new Error(second.error.code);
  const done = executeCommand(second.state, "host", { type: "RESOLVE_DECISION", decisionId: second.state.pendingDecision!.id, selectedOptionIds: [] }, content, fail); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.health).toBe(state.players[0]!.health - 2);
  expect(done.state.pendingDecision).toBeUndefined(); expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});
