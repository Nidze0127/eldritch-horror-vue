import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("closes Lost Carcosa Gate with Sword and Silver Key", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const context = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, context));
  const done = run(run(good(resolveOtherWorldEncounter(state, "host", "gate", content, context))));
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("charges a physical Clue and protects the restored checkpoint", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!first.ok) throw new Error(first.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: first.state.pendingDecision!.id, selectedOptionIds: ["die-0"] };
  for (const field of ["checkpoint", "gate", "queue", "sword", "clue"]) {
    const bad = structuredClone(first.state);
    if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
    if (field === "gate") bad.activeGateIds = [];
    if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "sword") bad.privateState.deckOrderById.artifacts!.push(sword);
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    expect(executeCommand(bad, "host", command, content, spellContext).ok).toBe(false);
  }
  expect(executeCommand(first.state, "guest", command, content, spellContext).ok).toBe(false);
  const paid = executeCommand(JSON.parse(JSON.stringify(first.state)), "host", command, content, { ...spellContext, rollDie: () => 6 });
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(paid.state.players[0]!.clues).toBe(0);
  expect(executeCommand(paid.state, "host", command, content, spellContext).ok).toBe(false);
});

it.each(["delay", "sanity", "paranoia"])("resolves Lost Carcosa %s branch with Sword", branch => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], die: number) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die }));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => branch === "paranoia" ? 6 : 1 }));
  const next = run(start, [], 1);
  const done = run(next, branch === "delay" ? ["accept"] : branch === "sanity" ? ["skip"] : [], 1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
  if (branch === "delay") expect(done.players[0]!.delayed).toBe(true);
  if (branch === "sanity") expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity! - 2);
  if (branch === "paranoia") expect(done.players[0]!.conditionIds).toContain("condition_paranoia_01");
});

it.each(["norman", "trish", "statue", "foreign", "duplicate", "tree"]) ("rejects unsupported %s before Lost Carcosa draw", variant => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_12", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "statue" || variant === "foreign") { const holder = state.players[variant === "statue" ? 0 : 1]!; holder.locationId = state.players[0]!.locationId; holder.artifactIds = [...(holder.artifactIds ?? []), statue]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(state).toEqual(before); expect(rolls).toBe(0);
});

it("uses Silver Key free rerolls independently on Observation and Lore", () => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], die: number) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die }));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const rerolled = run(first, ["silver-key-reroll:0"], 6);
  expect(rerolled.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  const lore = run(rerolled, [], 1);
  expect(lore.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const second = run(lore, ["silver-key-reroll:0"], 6);
  const done = run(second, [], 6);
  expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
});
