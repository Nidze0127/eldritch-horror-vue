import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects an unknown field on a Silver Key Other World Clue cost before the draw", () => {
  const { state, content } = keyWorldFixture();
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(card => card !== id)];
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(card => card.id === id)!;
  const instruction = card.sections.initial as { cost: Array<Record<string, unknown>> };
  instruction.cost[0]!.unexplained = true;
  const before = structuredClone(state);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});

it("rejects a changed Clue cost after JSON restoration without consuming the discount", () => {
  const { state, content } = keyWorldFixture();
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(card => card !== id)];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state)) as typeof state;
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(card => card.id === id)!;
  (card.sections.initial as { cost: Array<Record<string, unknown>> }).cost[0]!.unexplained = true;
  const before = structuredClone(restored);
  let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_CONTENT_MISSING");
  expect(rolls).toBe(0);
  expect(restored).toEqual(before);
});
