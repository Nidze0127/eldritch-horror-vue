import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("uses the Key discount on Yuggoth 15 with Sword and closes the bound Gate", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_15", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, ctx);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.activeTest!.skill).toBe("lore");
  expect(paid.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  const done = executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: paid.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each([["accept", 6], ["accept", 1], ["accept-silver-key", 1], ["skip", 6], ["skip", 1]] as const)("resolves %s with die %i", (option, die) => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_15", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const ctx = { ...spellContext, rollDie: () => die };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: [option] };
  expect(executeCommand(start.state, "guest", command, content, ctx).ok).toBe(false);
  for (const field of ["gate", "clue", "sword", "seal"]) {
    const bad = structuredClone(start.state);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "seal") delete bad.privateState.silverKeyEncounter;
    const before = structuredClone(bad); let rolls = 0;
    expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return die; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  const test = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", command, content, ctx);
  if (!test.ok) throw new Error(test.error.code);
  expect(test.state.activeTest!.skill).toBe(option === "skip" ? "will" : "lore");
  expect(test.state.players[0]!.clues).toBe(option === "accept" ? 0 : 1);
  expect(test.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "accept" ? ["clue-0"] : []);
  expect(test.state.privateState.silverKey!.discountUsedRound).toBe(option === "accept-silver-key" ? 1 : undefined);
  const done = executeCommand(test.state, "host", { type: "RESOLVE_DECISION", decisionId: test.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual(die === 6 ? [] : ["gate"]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
  if (die === 1 && option !== "skip") expect(done.state.players[0]!.conditionIds).toContain("condition_hallucinations_01");
  if (die === 1 && option === "skip") expect(done.state.players[0]!.health).toBe(state.players[0]!.health - 1);
  expect(executeCommand(done.state, "host", command, content, ctx).ok).toBe(false);
});

it.each(["norman", "trish", "statue", "peer", "tree", "duplicate"])("rejects unsupported %s before draw", variant => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_15", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "statue" || variant === "peer") { const holder = state.players[variant === "peer" ? 1 : 0]!; holder.locationId = state.players[0]!.locationId; holder.artifactIds = [...(holder.artifactIds ?? []), statue]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(rolls).toBe(0);
});

it("keeps the free Other World reroll after the discounted payment", () => {
  const { state, content } = keyWorldFixture(); const card = "encounter_other_world_15", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext); if (!start.ok) throw new Error(start.error.code);
  const test = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, { ...spellContext, rollDie: () => 1 }); if (!test.ok) throw new Error(test.error.code);
  expect(test.state.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const rerolled = executeCommand(test.state, "host", { type: "RESOLVE_DECISION", decisionId: test.state.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, { ...spellContext, rollDie: () => 6 }); if (!rerolled.ok) throw new Error(rerolled.error.code);
  expect(rerolled.events).toEqual(expect.arrayContaining([expect.objectContaining({ type: "TEST_DIE_REROLLED", dieIndex: 0, result: 6 })]));
  expect(rerolled.state.privateState.silverKey!.discountUsedRound).toBe(1); expect(rerolled.state.activeGateIds).toEqual([]);
});
