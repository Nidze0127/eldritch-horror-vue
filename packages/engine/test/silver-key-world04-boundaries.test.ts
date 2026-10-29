import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
function fixture() {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_04";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  return { state, content, card };
}
function good(result: CommandResult) { if (!result.ok) throw new Error(result.error.code); return result.state; }
it("closes the Gate without awarding Clues when already Delayed", () => {
  const { state, content, card } = fixture(); state.players[0]!.delayed = true;
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const done = good(executeCommand(JSON.parse(JSON.stringify(pending)), "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.pendingDecision).toBeUndefined(); expect(done.players[0]!.delayed).toBe(true);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual([]);
  expect(done.privateState.tokenPoolById.clues).toEqual(["clue-0", "clue-1"]);
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});
it("spends a physical Clue and retains the free Key reroll on the next test", () => {
  const { state, content, card } = fixture(); content.clues = [{ id: "clue", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: first.pendingDecision!.id, selectedOptionIds: ["die-0"] };
  expect(executeCommand(first, "guest", command, content, ctx).ok).toBe(false);
  const paid = good(executeCommand(JSON.parse(JSON.stringify(first)), "host", command, content, ctx));
  expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["clue"]);
  expect(paid.privateState.tokenPoolById["held_clues:host"]).toEqual([]);
  expect(paid.privateState.silverKey?.discountUsedRound).toBeUndefined();
  expect(paid.players[0]!.clues).toBe(0); expect(paid.activeTest!.skill).toBe("lore");
  const firstFree = good(executeCommand(paid, "host", { type: "RESOLVE_DECISION", decisionId: paid.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, ctx));
  const second = good(executeCommand(firstFree, "host", { type: "RESOLVE_DECISION", decisionId: firstFree.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(second.activeTest!.skill).toBe("influence");
  expect(second.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const free = good(executeCommand(JSON.parse(JSON.stringify(second)), "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, ctx));
  const done = good(executeCommand(free, "host", { type: "RESOLVE_DECISION", decisionId: free.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.privateState.silverKey?.discountUsedRound).toBeUndefined();
  expect(done.doom).toBe(9); expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue"]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});
