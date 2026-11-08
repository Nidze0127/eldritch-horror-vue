import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend a physical Clue to reroll two dice with Sword and Key in Lost Carcosa 17", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = success) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const rolled = choose(start, ["trish-clue:0:1"]);
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  expect(rolled.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  const second = choose(rolled, []);
  const done = choose(second, []);
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["gate", "clue", "sword", "seal"])("rejects altered %s before Trish pays or rolls", field => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!start.ok) throw new Error(start.error.code);
 const bad = structuredClone(start.state); if (field === "gate") bad.activeGateIds = []; if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = []; if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword); if (field === "seal") delete bad.privateState.silverKeyEncounter;
 const before = structuredClone(bad); let rolls = 0;
 const result = executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
 expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(bad).toEqual(before);
});

it.each(["trish-key:0:1", "silver-key-reroll:0"])("uses %s and resolves the failure branch", option => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; }; const choose = (s: typeof state, options: string[]) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const rolled = choose(start, [option]);
 expect(rolled.privateState.silverKey!.discountUsedRound).toBe(option.startsWith("trish-key") ? 1 : undefined);
 const second = choose(rolled, []); const done = choose(second, []);
 expect(done.players[0]!.health).toBe(state.players[0]!.health - 2); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["statue", "duplicate-trish"])("keeps %s outside this combination", variant => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
 state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 if (variant === "statue") { const id = "artifact_grotesque_statue"; state.players[0]!.artifactIds!.push(id); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(value => value !== id); }
 else { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
 const before = structuredClone(state); let rolls = 0; const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
 expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } }); expect(rolls).toBe(0); expect(state).toEqual(before);
});
