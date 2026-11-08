import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("requires peer Trish consent before a Sword, Statue and Key owner rerolls in City 09", () => {
  const { state, content } = keyWorldFixture(); content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const statue = "artifact_grotesque_statue"; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_09";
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


it.each(["allow", "decline"])("preserves physical Clue and City Gate after peer %s", answer => {
 const { state, content } = keyWorldFixture(); content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"]; const statue = "artifact_grotesque_statue"; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_09";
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
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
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

it("requests fresh peer consent on City's second test", () => {
 const { state, content } = keyWorldFixture(); content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"]; const statue = "artifact_grotesque_statue"; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_09";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 let nextId = 0; const ctx = { ...spellContext, createId: () => `decision-${nextId++}`, rollDie: () => 6 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; }; const choose = (s: typeof state, player: string, options: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const firstConsent = good(choose(first, "host", ["trish-clue:0:1"])); const firstApproved = good(choose(firstConsent, "guest", ["allow"])); const firstRolled = good(choose(firstApproved, "host", ["trish-clue:0:1"])); const second = good(choose(firstRolled, "host", []));
 const consent = good(choose(second, "host", ["trish-key:0:1"])); expect(consent.pendingDecision!.id).not.toBe(firstConsent.pendingDecision!.id); expect(consent.pendingDecision!.playerId).toBe("guest");
 const approved = good(choose(consent, "guest", ["allow"])); const rolled = good(choose(approved, "host", ["trish-key:0:1"])); const done = good(choose(rolled, "host", []));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});



it.each(["accept-silver-key", "skip"])("resolves failed Will payment %s after peer consent", option => {
 const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue"; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_09";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, ids: string[]) => good(executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const consent = choose(start, "host", ["trish-clue:0:1"]);
 const approved = choose(consent, "guest", ["allow"]); expect(approved.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 const rolled = choose(approved, "host", ["trish-clue:0:1"]); expect(rolled.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
 const payment = choose(rolled, "host", []); expect(payment.pendingDecision!.optionIds).toContain("accept-silver-key");
 for (const mutate of [
  (s: typeof state) => { s.activeGateIds = []; },
  (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== statue); },
 ]) {
  const changed = structuredClone(payment); mutate(changed); const before = structuredClone(changed); let rolls = 0;
  const result = executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: [option] }, content, { ...ctx, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before);
 }
 const done = choose(JSON.parse(JSON.stringify(payment)), "host", [option]);
 expect(done.players[0]!.conditionIds?.includes("condition_hallucinations_01") ?? false).toBe(option === "skip");
 expect(done.privateState.silverKey!.discountUsedRound).toBe(option === "accept-silver-key" ? 1 : undefined);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("loses two Health and leaves the Gate on failed Lore with peer Trish", () => {
 const condition = "condition_hallucinations_01";
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_09";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{ id: condition, kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = [condition];
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const lore = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 }));
 const done = good(executeCommand(lore, "host", { type: "RESOLVE_DECISION", decisionId: lore.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext));
 expect(done.players[0]!.health).toBe(state.players[0]!.health - 2); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["norman", "self", "duplicate-statue", "changed-tree"])("rejects unsupported %s before drawing", variant => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_09";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
 if (variant === "self") { state.players[0]!.investigatorId = "trish_scarborough"; state.players[1]!.investigatorId = "lily_chen"; }
 if (variant === "duplicate-statue") state.players[0]!.artifactIds!.push(statue);
 if (variant === "changed-tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
 const before = structuredClone(state); let rolls = 0; const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
 expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
