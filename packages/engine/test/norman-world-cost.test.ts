import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("lets Norman pay the optional Clue with Sanity while preserving Silver Key", () => {
  const { state, content } = keyWorldFixture();
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.clues = 0;
  state.privateState.tokenPoolById["held_clues:host"] = [];
  const initialSanity = state.players[0]!.sanity;
  const pending = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  expect(pending.ok).toBe(true);
  if (!pending.ok) return;
  expect(pending.state.pendingDecision!.optionIds).toContain("accept-norman");
  const restored = JSON.parse(JSON.stringify(pending.state));
  const paid = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["accept-norman"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!paid.ok) throw new Error(JSON.stringify(paid.error));
  if (!paid.ok) return;
  expect(paid.events).toContainEqual({ type: "SANITY_SPENT_FOR_CLUE_PAYMENT", playerId: "host", amount: 1 });
  expect(paid.state.players[0]!.sanity).toBe(initialSanity - 1);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(paid.state.activeTest!.skill).toBe("will");
  const done = executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: paid.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.otherWorldDiscardIds).toEqual([id]);
});


it("combines the Key discount and Norman substitution for a two-Clue cost", () => {
  const { state, content } = keyWorldFixture();
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  content.otherWorldEncounters = JSON.parse(JSON.stringify(content.otherWorldEncounters).replaceAll('"cost":[{"kind":"clues","amount":-1}]', '"cost":[{"kind":"clues","amount":-2}]'));
  const pending = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!pending.ok) throw new Error(pending.error.code);
  expect(pending.state.pendingDecision!.optionIds).toEqual(["accept-silver-key-norman", "skip"]);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: pending.state.pendingDecision!.id, selectedOptionIds: ["accept-silver-key-norman"] };
  expect(executeCommand(pending.state, "guest", command, content, spellContext).ok).toBe(false);
  const result = executeCommand(JSON.parse(JSON.stringify(pending.state)), "host", command, content, { ...spellContext, rollDie: () => 1 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(result.state.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(result.state.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
  expect(result.events).toContainEqual({ type: "ARTIFACT_CLUE_DISCOUNT_USED", playerId: "host", artifactId: "artifact_the_silver_key", nominalClues: 2, cluesSpent: 0 });
  expect(executeCommand(result.state, "host", command, content, spellContext).ok).toBe(false);
});

it("offers Norman payment after the Key discount is exhausted and rejects altered restoration", () => {
  const { state, content } = keyWorldFixture(); const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.privateState.silverKey!.discountUsedRound = 1;
  const pending = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!pending.ok) throw new Error(pending.error.code);
  expect(pending.state.pendingDecision!.optionIds).toEqual(["accept-norman", "skip"]);
  const corrupted = JSON.parse(JSON.stringify(pending.state)); corrupted.players[0].sanity--;
  const before = structuredClone(corrupted); let rolls = 0;
  const rejected = executeCommand(corrupted, "host", { type: "RESOLVE_DECISION", decisionId: corrupted.pendingDecision.id, selectedOptionIds: ["accept-norman"] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(rejected.ok).toBe(false); expect(corrupted).toEqual(before); expect(rolls).toBe(0);
});
