import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("closes Dreamlands 07 Gate with Silver Key, Sword and Statue after both successful tests", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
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
  const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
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
  const { state, content } = keyWorldFixture(); const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!first.ok) throw new Error(first.error.code);
  const pool = first.state.activeTest!.dicePool;
  expect(pool).toBe(Math.max(1, content.investigators.mark_harrigan!.skills.will - 1 + 1));
  const next = executeCommand(JSON.parse(JSON.stringify(first.state)), "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: ["die-0"] }, content, { ...spellContext, rollDie: () => 1 }); if (!next.ok) throw new Error(next.error.code);
  expect(next.state.players[0]!.clues).toBe(0); expect(next.state.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]); expect(next.state.activeTest!.dicePool).toBe(pool);
});


it.each(["foreign", "duplicate", "duplicate-statue", "tree", "norman", "trish"])("rejects %s before drawing", variant => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  if (variant === "foreign") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_the_pallid_mask"]; }
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "duplicate-statue") state.privateState.deckOrderById.artifacts!.push("artifact_grotesque_statue");
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "trish") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.investigatorId = "trish_scarborough"; }
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(state).toEqual(before);
});


it("renews the free Key reroll for the Strength test", () => {
  const { state, content } = keyWorldFixture(); const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, fail); if (!start.ok) throw new Error(start.error.code);
  const used = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, pass); if (!used.ok) throw new Error(used.error.code);
  expect(used.state.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  expect(used.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
  const strength = executeCommand(used.state, "host", { type: "RESOLVE_DECISION", decisionId: used.state.pendingDecision!.id, selectedOptionIds: [] }, content, pass); if (!strength.ok) throw new Error(strength.error.code);
  expect(strength.state.activeTest!.skill).toBe("strength"); expect(strength.state.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
});
