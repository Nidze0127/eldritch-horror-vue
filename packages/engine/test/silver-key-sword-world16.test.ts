import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("spends the Key discount to close the encountered Gate while holding the Sword", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_16", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const choice = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const done = executeCommand(JSON.parse(JSON.stringify(choice.state)), "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, ctx);
  expect(done).toMatchObject({ ok: true, state: { activeGateIds: [], otherWorldDiscardIds: [card] } });
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.privateState.silverKey!.discountUsedRound).toBe(1);
});

it.each(["accept", "skip"])("handles physical Clue payment or refusal: %s", option => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  expect(first.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.will);
  const choice = good(run(first, []));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: choice.pendingDecision!.id, selectedOptionIds: [option] };
  expect(executeCommand(choice, "guest", command, content, ctx).ok).toBe(false);
  for (const field of ["gate", "sword", "clue", "checkpoint"] as const) {
    const bad = structuredClone(choice);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "checkpoint") bad.pendingLocationEncounter!.queue = [];
    expect(executeCommand(bad, "host", command, content, ctx).ok).toBe(false);
  }
  let done = good(run(choice, [option]));
  if (option === "skip") done = good(run(done, ["accept"]));
  expect(done.players[0]!.clues).toBe(option === "accept" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "accept" ? ["clue-0"] : []);
  expect(done.activeGateIds).toEqual(option === "accept" ? [] : ["gate"]);
  expect(Boolean(done.players[0]!.delayed)).toBe(option === "skip");
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it.each(["close", "loss"])("resolves the successful Will branch: %s", branch => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => branch === "close" ? 6 : 1 }));
  expect(lore.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.lore);
  const done = good(executeCommand(lore, "host", { type: "RESOLVE_DECISION", decisionId: lore.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext));
  expect(done.activeGateIds).toEqual(branch === "close" ? [] : ["gate"]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (branch === "loss" ? 1 : 0));
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["norman", "trish", "peer-trish", "statue", "peer-artifact", "duplicate-sword", "changed-sword", "changed-tree"])("rejects unsupported %s before drawing", variant => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "trish") state.players[0]!.investigatorId = "trish_scarborough";
  if (variant === "peer-trish") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.investigatorId = "trish_scarborough"; }
  if (variant === "statue") { state.players[0]!.artifactIds!.push("artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (variant === "peer-artifact") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_grotesque_statue"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (variant === "duplicate-sword") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "changed-sword") { content.artifacts = structuredClone(content.artifacts); content.artifacts!.find(c => c.id === sword)!.engineEffects = []; }
  if (variant === "changed-tree") { content.otherWorldEncounters = structuredClone(content.otherWorldEncounters); content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] }; }
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it("restores the Key's one free reroll without granting a second use", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!first.ok) throw new Error(first.error.code);
  expect(first.state.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const rerolled = executeCommand(JSON.parse(JSON.stringify(first.state)), "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, ctx);
  if (!rerolled.ok) throw new Error(JSON.stringify(rerolled.error));
  expect(rerolled.state.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  expect(rerolled.state.players[0]!.clues).toBe(0);
  expect(rerolled.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
});
