import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("closes the bound Gate and gains physical Clues after Delay on Other World 04", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome";
  state.ancientOneId = "azathoth"; state.doom = 10;
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  expect(start.activeTest!.dicePool).toBe(Math.max(1, content.investigators.mark_harrigan!.skills.lore - 1));
  const choice = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(structuredClone(choice), "host", { type: "RESOLVE_DECISION", decisionId: choice.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, ctx));
  expect(done.players[0]!.delayed).toBe(true);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("rejects a foreign or tampered restored choice after closing the Gate", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: choice.pendingDecision!.id, selectedOptionIds: ["skip"] };
  expect(executeCommand(choice, "guest", command, content, ctx).ok).toBe(false);
  const broken = structuredClone(choice); broken.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  expect(executeCommand(broken, "host", command, content, ctx).ok).toBe(false);
  const done = good(executeCommand(JSON.parse(JSON.stringify(choice)), "host", command, content, ctx));
  expect(done.activeGateIds).toEqual([]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it("advances Doom once after both tests fail", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const second = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(JSON.parse(JSON.stringify(second)), "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.doom).toBe(9);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});


it.each(["norman", "self-trish", "peer-trish", "statue", "peer-artifact", "tree", "duplicate"])("rejects unsupported %s before drawing", variant => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "self-trish") state.players[0]!.investigatorId = "trish_scarborough";
  if (variant === "peer-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "statue" || variant === "peer-artifact") { const player = state.players[variant === "statue" ? 0 : 1]!; player.locationId = state.players[0]!.locationId; player.artifactIds = [...(player.artifactIds ?? []), statue]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each(["silver-key-discount:0", "die-0"])("pays reroll with %s and rejects altered sources", payment => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: [payment] };
  for (const field of ["gate", "clue", "sword", "checkpoint"]) {
    const bad = structuredClone(start.state);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "checkpoint") bad.pendingLocationEncounter!.queue = [];
    const before = structuredClone(bad); let rolls = 0;
    expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", command, content, ctx);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.clues).toBe(payment === "die-0" ? 0 : 1);
  expect(paid.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(payment === "die-0" ? ["clue-0"] : []);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(payment === "die-0" ? undefined : 1);
});

it("offers the free Key reroll only once in the Lore test", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const result = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, ctx);
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  expect(result.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
});
