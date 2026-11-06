import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("resolves Lost Carcosa with Sword, Statue and Key while conserving the Gate and Clues", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const paid = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: ["die-0"] }, content, ctx));
  expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  const choice = good(executeCommand(paid, "host", { type: "RESOLVE_DECISION", decisionId: paid.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(choice, "host", { type: "RESOLVE_DECISION", decisionId: choice.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, ctx));
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["statue", "sword", "gate", "clue", "queue"])("rejects changed %s before resolving a restored reroll", field => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!result.ok) throw new Error(result.error.code);
  const bad = JSON.parse(JSON.stringify(result.state)) as typeof state;
  if (field === "statue" || field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== (field === "statue" ? statue : sword));
  if (field === "gate") bad.activeGateIds = [];
  if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "queue") bad.pendingLocationEncounter!.queue = [];
  const before = structuredClone(bad); let rolls = 0;
  const command = { type: "RESOLVE_DECISION" as const, decisionId: bad.pendingDecision!.id, selectedOptionIds: ["silver-key-discount:0"] };
  expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(bad).toEqual(before); expect(rolls).toBe(0);
});

it("uses the Key discount at zero Clues and advances Doom after both failures", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const paid = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: ["silver-key-discount:0"] }, content, ctx));
  expect(paid.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(paid.players[0]!.clues).toBe(0);
  expect(paid.privateState.tokenPoolById.clue_discard ?? []).toEqual([]);
  const second = good(executeCommand(paid, "host", { type: "RESOLVE_DECISION", decisionId: paid.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(second, "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.doom).toBe(9); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("rejects a duplicate Statue before drawing or rolling", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(state).toEqual(before); expect(rolls).toBe(0);
});
