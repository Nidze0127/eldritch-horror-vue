import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult, type GameState } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
function good(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }
function fixture(clues = 0) {
  const f = keyWorldFixture(), id = "encounter_other_world_14";
  f.state.privateState.deckOrderById["encounter:other_world"] = [id, ...f.state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  f.content.clues = Array.from({ length: clues }, (_, i) => ({ id: `clue-${i}`, locationId: "arkham" }));
  f.state.players[0]!.clues = clues;
  f.state.privateState.tokenPoolById["held_clues:host"] = f.content.clues.map(c => c.id);
  return f;
}
it("keeps Norman's unimplemented optional substitution interaction closed before drawing", () => {
  const { state, content } = fixture(); state.players[0]!.investigatorId = "norman_withers";
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(state).toEqual(before); expect(rolls).toBe(0);
});
it("pays card 14 at zero Clues with an explicit discount, restores its Will test and closes the original Gate once", () => {
  const { state, content } = fixture();
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  expect(pending.pendingDecision!.optionIds).toEqual(["accept-silver-key", "skip"]);
  const pay = (s: GameState, option: string) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, content, { ...spellContext, rollDie: () => 6 });
  const paid = good(pay(pending, "accept-silver-key"));
  expect(paid.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(paid.players[0]!.clues).toBe(0);
  const done = paid.pendingDecision ? good(executeCommand(paid, "host", { type: "RESOLVE_DECISION", decisionId: paid.pendingDecision.id, selectedOptionIds: [] }, content, spellContext)) : paid;
  expect(done.activeGateIds).toEqual([]);
  expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_14"]);
});
it.each(["accept", "accept-silver-key", "skip"])("keeps full payment, discount and decline independent: %s", option => {
  const { state, content } = fixture(1);
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  expect(pending.pendingDecision!.optionIds).toEqual(["accept", "accept-silver-key", "skip"]);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: pending.pendingDecision!.id, selectedOptionIds: [option] };
  expect(executeCommand(pending, "guest", command, content, spellContext).ok).toBe(false);
  const result = good(executeCommand(JSON.parse(JSON.stringify(pending)), "host", command, content, { ...spellContext, rollDie: () => 1 }));
  expect(result.players[0]!.clues).toBe(option === "accept" ? 0 : 1);
  expect(result.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "accept" ? ["clue-0"] : []);
  expect(result.privateState.silverKey!.discountUsedRound).toBe(option === "accept-silver-key" ? 1 : undefined);
  expect(result.activeTest!.skill).toBe(option === "skip" ? "strength" : "will");
  expect(executeCommand(result, "host", command, content, spellContext).ok).toBe(false);
});
it.each([0, 1])("honors exhausted discount with %i held Clues", clues => {
  const { state, content } = fixture(clues); state.privateState.silverKey!.discountUsedRound = 1;
  const result = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  if (clues) expect(result.pendingDecision!.optionIds).toEqual(["accept", "skip"]);
  else expect(result.activeTest!.skill).toBe("strength");
});
it.each(["cost", "gate", "clues", "seal"])("rejects restored optional %s corruption without RNG or mutation", field => {
  const { state, content } = fixture(1);
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  if (field === "cost") { const node = pending.pendingLocationEncounter!.queue[0]!; if (node.kind === "optional") node.cost = [{ kind: "clues", amount: -2 }]; }
  if (field === "gate") pending.activeGateIds = [];
  if (field === "clues") pending.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "seal") delete pending.privateState.silverKeyEncounter;
  const before = structuredClone(pending); let rolls = 0;
  expect(executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(pending).toEqual(before);
});
it("pays nominal two Clues with one physical Clue and one discount", () => {
  const { state, content } = fixture(1);
  content.otherWorldEncounters = JSON.parse(JSON.stringify(content.otherWorldEncounters).replaceAll('"cost":[{"kind":"clues","amount":-1}]', '"cost":[{"kind":"clues","amount":-2}]'));
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  expect(pending.pendingDecision!.optionIds).toEqual(["accept-silver-key", "skip"]);
  const result = executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, { ...spellContext, rollDie: () => 1 });
  const paid = good(result);
  if (!result.ok) throw new Error("payment failed");
  expect(result.events).toContainEqual({ type: "CLUES_DISCARDED", playerId: "host", amount: 1 });
  expect(result.events).toContainEqual({ type: "ARTIFACT_CLUE_DISCOUNT_USED", playerId: "host", artifactId: "artifact_the_silver_key", nominalClues: 2, cluesSpent: 1 });
  expect(paid.players[0]!.clues).toBe(0); expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  expect(paid.privateState.silverKey!.discountUsedRound).toBe(1);
});
