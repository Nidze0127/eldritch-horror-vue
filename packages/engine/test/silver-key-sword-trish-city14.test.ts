import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("requires peer Trish consent before a Sword and Key owner rerolls in City 14", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const test = executeCommand(choice.state, "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, ctx);
  if (!test.ok) throw new Error(test.error.code);
  const request = executeCommand(test.state, "host", { type: "RESOLVE_DECISION", decisionId: test.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, ctx);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  expect(executeCommand(request.state, "host", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, ctx)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
});
it.each(["allow", "decline"])("binds %s consent and physical Clue before reroll", answer => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, selectedOptionIds: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const test = good(choose(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)), "host", ["skip"]));
 expect(test.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.strength);
 const consent = good(choose(test, "host", ["trish-clue:0:1"]));
 const approved = good(choose(JSON.parse(JSON.stringify(consent)), "guest", [answer]));
 const option = answer === "allow" ? "trish-clue:0:1" : "die-0"; expect(approved.pendingDecision!.optionIds).toEqual([option]);
 for (const mutate of [
  (s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
 ]) { const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); expect(choose(changed, "host", [option]).ok).toBe(false); expect(changed).toEqual(before); }
 const rerolled = good(choose(approved, "host", [option])); expect(rerolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const done = good(choose(rerolled, "host", [])); expect(done.players[0]!.health).toBe(state.players[0]!.health - 1); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it("uses the Key discount for City payment then closes the Gate after peer-approved physical rerolls", () => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, selectedOptionIds: string[], context = ctx) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, context);
 const test = good(choose(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)), "host", ["accept-silver-key"]));
 expect(test.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.will); expect(test.pendingDecision!.optionIds).not.toContain("trish-key:0:1");
 const consent = good(choose(test, "host", ["trish-clue:0:1"])); const approved = good(choose(consent, "guest", ["allow"]));
 const rolled = good(choose(approved, "host", ["trish-clue:0:1"], success)); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
 expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const done = good(choose(rolled, "host", [])); expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each(["self", "norman", "statue", "peer artifact"])("keeps %s combination guarded", variant => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_14";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 if (variant === "self") state.players[0]!.investigatorId = "trish_scarborough";
 else { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
 if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
 if (variant === "statue" || variant === "peer artifact") { const id = "artifact_grotesque_statue"; state.players[variant === "statue" ? 0 : 1]!.artifactIds = [...(state.players[variant === "statue" ? 0 : 1]!.artifactIds ?? []), id]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(value => value !== id); }
 const before = structuredClone(state); let rolls = 0; const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
 expect(result.ok).toBe(false); expect(state).toEqual(before); expect(rolls).toBe(0);
});
