import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult, type GameState } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
function good(result: CommandResult): GameState {
  if (!result.ok) throw new Error(result.error.code);
  return result.state;
}
it("card 16 offers the Key after a failed test and closes its original Gate once", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_16";
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const context = { ...spellContext, rollDie: () => 1 };
  const rolled = good(resolveOtherWorldEncounter(state, "host", "gate", content, context));
  const decide = (s: GameState, selectedOptionIds: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", {
    type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds,
  }, content, context));
  const choice = decide(rolled, []);
  expect(choice.pendingDecision!.optionIds).toEqual(["accept-silver-key", "skip"]);
  expect(choice.players[0]!.clues).toBe(0);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: choice.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] };
  expect(executeCommand(choice, "guest", command, content, context).ok).toBe(false);
  const paid = executeCommand(JSON.parse(JSON.stringify(choice)), "host", command, content, context);
  const done = good(paid);
  if (!paid.ok) throw new Error("payment failed");
  expect(paid.events.filter(event => event.type === "GATE_CLOSED")).toEqual([{ type: "GATE_CLOSED", playerId: "host", gateId: "gate" }]);
  expect(done.activeGateIds).toEqual([]);
  expect(done.discardedGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
});


