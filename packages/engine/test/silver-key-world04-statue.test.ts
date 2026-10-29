import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("closes the bound Gate and gains physical Clues after Delay on Other World 04", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", statue = "artifact_grotesque_statue";
  state.ancientOneId = "azathoth"; state.doom = 10;
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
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
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_04";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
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
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_04";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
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
