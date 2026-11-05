import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

function setup(will: number, sanity: number) {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  state.players[0]!.sanity = sanity;
  const original = content.investigators.mark_harrigan!;
  content.investigators = { ...content.investigators, norman_withers: { ...original, skills: { ...original.skills, will } } };
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0;
  const context = { ...spellContext, createId: () => `boundary-${++ids}`, rollDie: () => 1 };
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!result.ok) throw new Error(result.error.code);
  return { state: result.state, content, context };
}

it("allows Norman's single die reroll without requesting peer consent", () => {
  const { state, content, context } = setup(2, 2);
  expect(state.activeTest!.dice).toHaveLength(1);
  expect(state.pendingDecision!.optionIds).toContain("norman-sanity:0");
  expect(state.pendingDecision!.optionIds.some(id => id.startsWith("trish-norman:"))).toBe(false);
  const result = executeCommand(state, "host", { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, context);
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.sanity).toBe(1);
  expect(result.events.filter(event => event.type === "TEST_DIE_REROLLED")).toHaveLength(1);
  expect(result.state.pendingDecision?.playerId).toBe("host");
});

it("does not offer Norman's last Sanity even with peer Trish", () => {
  const { state, content, context } = setup(4, 1);
  expect(state.pendingDecision!.optionIds.some(id => id.startsWith("norman-sanity:") || id.startsWith("trish-norman:"))).toBe(false);
  const before = structuredClone(state);
  const result = executeCommand(state, "host", { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: ["trish-norman:0:1"] }, content, context);
  expect(result.ok).toBe(false);
  expect(state).toEqual(before);
});
