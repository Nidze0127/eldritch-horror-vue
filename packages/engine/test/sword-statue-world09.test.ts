import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("resolves Other World 09 with the Silver Key discount while holding the Statue and Sword", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_09", statue = "artifact_grotesque_statue";
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  state.players[0]!.artifactIds!.push(statue, "artifact_sword_of_saint_jerome");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_sword_of_saint_jerome");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const started = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!started.ok) throw new Error(started.error.code);
  const test = executeCommand(started.state, "host", { type: "RESOLVE_DECISION", decisionId: started.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!test.ok) throw new Error(test.error.code);
  expect(test.state.pendingDecision!.optionIds).toContain("accept-silver-key");
  const done = executeCommand(JSON.parse(JSON.stringify(test.state)), "host", { type: "RESOLVE_DECISION", decisionId: test.state.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, ctx);
  expect(done).toMatchObject({ ok: true, state: { activeGateIds: ["gate"], otherWorldDiscardIds: [card] } });
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.state.players[0]!.conditionIds ?? []).not.toContain("condition_hallucinations_01");
});

it.each(["accept", "skip"])("resolves card 09 %s with physical Clues and Hallucinations", option => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_09", statue = "artifact_grotesque_statue";
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.players[0]!.artifactIds!.push(statue, "artifact_sword_of_saint_jerome");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_sword_of_saint_jerome");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const pending = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: pending.pendingDecision!.id, selectedOptionIds: [option] };
  expect(executeCommand(pending, "guest", command, content, ctx).ok).toBe(false);
  for (const field of ["gate", "queue", "checkpoint", "clue", "statue"]) {
    const tampered = structuredClone(pending);
    if (field === "gate") tampered.activeGateIds = [];
    if (field === "queue") tampered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "checkpoint") tampered.privateState.silverKeyEncounter = undefined;
    if (field === "clue") tampered.privateState.tokenPoolById["held_clues:host"] = ["clue-0", "clue-0"];
    if (field === "statue") tampered.players[0]!.artifactIds = ["artifact_the_silver_key"];
    expect(executeCommand(tampered, "host", command, content, ctx).ok).toBe(false);
  }
  const done = good(executeCommand(JSON.parse(JSON.stringify(pending)), "host", command, content, ctx));
  expect(done.players[0]!.clues).toBe(option === "accept" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "accept" ? ["clue-0"] : []);
  expect((done.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(option === "skip");
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it.each([6, 1])("resolves card 09 Lore result %i after a successful Will test", die => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_09", statue = "artifact_grotesque_statue";
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  state.players[0]!.artifactIds!.push(statue, "artifact_sword_of_saint_jerome");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_sword_of_saint_jerome");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }));
  const resolved = good(executeCommand(lore, "host", { type: "RESOLVE_DECISION", decisionId: lore.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext));
  const done = resolved;
  expect(done.activeGateIds).toEqual(die === 6 ? [] : ["gate"]);
  if (die === 6) expect(done.privateState.deckOrderById.gates).toContain("gate");
  else expect(done.players[0]!.health).toBe(state.players[0]!.health - 2);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("rejects a changed card tree before drawing or resuming", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_09", statue = "artifact_grotesque_statue";
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  state.players[0]!.artifactIds!.push(statue, "artifact_sword_of_saint_jerome");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_sword_of_saint_jerome");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const altered = structuredClone(content);
  altered.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  expect(resolveOtherWorldEncounter(state, "host", "gate", altered, ctx).ok).toBe(false);
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const before = structuredClone(start.state);
  expect(executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, altered, ctx).ok).toBe(false);
  expect(start.state).toEqual(before);
});

function good(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }
it.each(["silver-key-discount:0", "die-0", "silver-key-reroll:0"])("pays reroll with %s and rejects altered sources", payment => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_09", sword = "artifact_sword_of_saint_jerome";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: [payment] };
  for (const field of ["gate", "clue", "sword", "statue", "checkpoint"]) {
    const bad = structuredClone(start.state);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "statue") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue");
    if (field === "checkpoint") bad.pendingLocationEncounter!.queue = [];
    const before = structuredClone(bad); let rolls = 0;
    expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  const success = { ...spellContext, rollDie: () => 6 };
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", command, content, success);
  if (!paid.ok) throw new Error(paid.error.code);
  if (payment === "silver-key-reroll:0") expect(paid.state.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  expect(paid.state.players[0]!.clues).toBe(payment === "die-0" ? 0 : 1);
  expect(paid.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(payment === "die-0" ? ["clue-0"] : []);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(payment === "silver-key-discount:0" ? 1 : undefined);
  const second = good(executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: paid.state.pendingDecision!.id, selectedOptionIds: [] }, content, success));
  const done = good(executeCommand(second, "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, success));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
