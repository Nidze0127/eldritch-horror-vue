import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("closes Dreamlands 07 Gate with Silver Key and Statue after both successful tests", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_07", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!first.ok) throw new Error(first.error.code);
  const second = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!second.ok) throw new Error(second.error.code);
  const done = executeCommand(JSON.parse(JSON.stringify(second.state)), "host", { type: "RESOLVE_DECISION", decisionId: second.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});


it.each([[6, 1], [1, 1]] as const)("applies printed failure after Will %i and Strength %i", (firstDie, secondDie) => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_07", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => firstDie });
  if (!first.ok) throw new Error(first.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] };
  expect(executeCommand(first.state, "guest", command, content, spellContext).ok).toBe(false);
  for (const field of ["gate", "checkpoint", "queue", "content"]) {
    const altered = structuredClone(first.state), rules = structuredClone(content);
    if (field === "gate") altered.activeGateIds = [];
    if (field === "checkpoint") altered.privateState.silverKeyEncounter = undefined;
    if (field === "queue") altered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "content") rules.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
    const before = structuredClone(altered);
    expect(executeCommand(altered, "host", command, rules, spellContext).ok).toBe(false);
    expect(altered).toEqual(before);
  }
  let result = executeCommand(JSON.parse(JSON.stringify(first.state)), "host", command, content, { ...spellContext, rollDie: () => secondDie });
  if (!result.ok) throw new Error(result.error.code);
  while (result.state.pendingDecision) {
    const options = result.state.pendingDecision.optionIds.includes("accept") ? ["accept"] : [];
    result = executeCommand(JSON.parse(JSON.stringify(result.state)), "host", { type: "RESOLVE_DECISION", decisionId: result.state.pendingDecision.id, selectedOptionIds: options }, content, spellContext);
    if (!result.ok) throw new Error(result.error.code);
  }
  expect(result.state.players[0]!.health).toBe(state.players[0]!.health - (firstDie === 6 ? 2 : 0));
  expect(result.state.players[0]!.delayed).toBe(true);
  expect((result.state.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(firstDie === 1);
  expect(result.state.activeGateIds).toEqual(["gate"]);
  expect(result.state.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(result.state, "host", command, content, spellContext).ok).toBe(false);
});

it("keeps the original Clue bonus after paying for a reroll", () => {
  const { state, content } = keyWorldFixture(); const card = "encounter_other_world_07", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!first.ok) throw new Error(first.error.code);
  const pool = first.state.activeTest!.dicePool;
  const next = executeCommand(JSON.parse(JSON.stringify(first.state)), "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: ["die-0"] }, content, { ...spellContext, rollDie: () => 1 }); if (!next.ok) throw new Error(next.error.code);
  expect(next.state.players[0]!.clues).toBe(0); expect(next.state.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]); expect(next.state.activeTest!.dicePool).toBe(pool);
});
