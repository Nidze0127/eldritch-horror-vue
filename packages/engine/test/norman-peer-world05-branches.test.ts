import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { holdSpell } from "./spell-fixtures.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["allow", "decline"])("preserves physical Clue and The Past Gate with Statue after peer %s", answer => {
 const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.influence = 2; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 content.investigators = { ...content.investigators, mark_harrigan: { ...content.investigators.mark_harrigan!, skills: { ...content.investigators.mark_harrigan!.skills, influence: 3 } } }; content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"]; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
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
 const done = good(choose(offer, "host", ["skip"], success));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("delays to gain two physical Clues before closing the Gate", () => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.influence = 2; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.clues = 0; state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const offer = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!offer.ok) throw new Error(offer.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: offer.state.pendingDecision!.id, selectedOptionIds: ["accept"] };
  for (const field of ["gate", "queue", "clue", "sword", "checkpoint"]) {
    const bad = structuredClone(offer.state);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "clue") bad.privateState.tokenPoolById.clues = ["clue-0", "clue-0"];
    if (field === "sword") bad.privateState.deckOrderById.artifacts!.push(sword);
    if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
    expect(executeCommand(bad, "host", command, content, ctx).ok).toBe(false);
  }
  expect(executeCommand(offer.state, "guest", command, content, ctx).ok).toBe(false);
  const done = executeCommand(JSON.parse(JSON.stringify(offer.state)), "host", command, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.delayed).toBe(true); expect(done.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  expect(done.state.activeGateIds).toEqual([]); expect(done.state.privateState.deckOrderById.gates).toContain("gate"); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each([1, 6])("resolves failed Influence and Strength %i without closing the Gate", die => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.influence = 2; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0"];
  state.players[0]!.health = 5; state.players[0]!.clues = 0; state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!first.ok) throw new Error(first.error.code + ": " + first.error.message);
  const second = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }); if (!second.ok) throw new Error(second.error.code + ": " + second.error.message);
  const done = executeCommand(second.state, "host", { type: "RESOLVE_DECISION", decisionId: second.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.health).toBe(die === 1 ? 0 : 5); expect(Boolean(done.state.pendingDefeat)).toBe(die === 1);
  expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["tree", "foreign", "duplicate-trish"])("rejects %s before draw for Norman and peer", variant => {
 const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
 if (variant === "foreign") { state.players[1]!.artifactIds = ["artifact_grotesque_statue"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
 if (variant === "duplicate-trish") state.players.push({ ...structuredClone(state.players[1]!), id: "third" });
 const before = structuredClone(state); let rolls = 0; expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
