import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each(["artifact_the_silver_key", "artifact_sword_of_saint_jerome", "artifact_grotesque_statue"])("peer Trish consents before Dreamlands and discard %s", selected => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_21", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const consent = choose(start, "host", ["trish-key:0:1"]);
 expect(consent.pendingDecision!.playerId).toBe("guest"); expect(executeCommand(consent, "host", { type: "RESOLVE_DECISION", decisionId: consent.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, ctx).ok).toBe(false);
 const approved = choose(consent, "guest", ["allow"]); const rolled = choose(approved, "host", ["trish-key:0:1"]); expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1);
  const second = choose(rolled, "host", []); const offer = choose(second, "host", []);
 const command = { type: "RESOLVE_DECISION" as const, decisionId: offer.pendingDecision!.id, selectedOptionIds: [selected] };
 for (const field of ["peer", "binding", "gate", "checkpoint", "queue", "sword"]) {
  const bad = structuredClone(offer); if (field === "peer") bad.players[1]!.locationId = "rome"; if (field === "binding") delete bad.pendingLocationEncounter!.trishPeer; if (field === "gate") bad.activeGateIds = []; if (field === "checkpoint") delete bad.privateState.silverKeyEncounter; if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] }); if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  const before = structuredClone(bad); let rolls = 0; expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(rolls).toBe(0); expect(bad).toEqual(before);
 }
 const done = choose(offer, "host", [selected]);
 expect(done.players[0]!.artifactIds).not.toContain(selected); expect([...done.privateState.deckOrderById.artifacts!, ...done.artifactDiscardIds!].filter(id => id === selected)).toHaveLength(1);
 expect(done.pendingLocationEncounter).toBeUndefined(); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["allow", "decline"])("preserves Clue until peer %s and asks again in Observation", answer => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_21", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue"); state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 let n = 0; const ctx = { ...spellContext, rollDie: () => 1, createId: () => `peer-${n++}` }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; }; const choose = (s: typeof state, player: string, ids: string[]) => good(executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const consent = choose(first, "host", ["trish-clue:0:1"]); expect(consent.activeTest!.dice).toEqual(first.activeTest!.dice); expect(consent.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 const approved = choose(consent, "guest", [answer]); expect(approved.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]); const rolled = choose(approved, "host", [answer === "allow" ? "trish-clue:0:1" : "die-0"]); expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const second = choose(rolled, "host", []); expect(second.activeTest!.skill).toBe("observation"); const again = choose(second, "host", ["trish-key:0:1"]); expect(again.pendingDecision!.playerId).toBe("guest"); expect(again.pendingDecision!.id).not.toBe(consent.pendingDecision!.id);
});

it.each(["accept", "skip"])("resolves Sword and Statue Dreamlands Lore success with %s", choice => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  state.players[0]!.investigatorId = "lily_chen"; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; state.players[0]!.artifactIds!.push(statue, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const offer = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(JSON.parse(JSON.stringify(offer)), "host", { type: "RESOLVE_DECISION", decisionId: offer.pendingDecision!.id, selectedOptionIds: [choice] }, content, ctx));
  expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0", "clue-1"]);
  expect(done.players[0]!.health).toBe(state.players[0]!.health - (choice === "accept" ? 1 : 0));
  expect(Boolean(done.players[0]!.delayed)).toBe(choice === "skip");
  expect(done.activeGateIds).toEqual(choice === "accept" ? [] : ["gate"]);
});

it("resolves Observation success with peer Trish and all three Artifacts", () => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_21";
 state.players[0]!.artifactIds!.push(sword, statue); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue); state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
 const second = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 6 }));
 const done = good(executeCommand(second, "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 6 }));
 expect(done.pendingLocationEncounter).toBeUndefined(); expect(done.players[0]!.artifactIds).toEqual(state.players[0]!.artifactIds); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["norman", "foreign", "duplicate-statue"])("rejects %s before drawing with peer Trish and Statue", variant => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_21";
 state.players[0]!.artifactIds!.push(sword, statue); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue); state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
 if (variant === "foreign") { state.players[1]!.artifactIds = ["artifact_ruby_of_rlyeh"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_ruby_of_rlyeh"); }
 if (variant === "duplicate-statue") state.players[0]!.artifactIds!.push(statue);
 const before = structuredClone(state); let rolls = 0; const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
 expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
