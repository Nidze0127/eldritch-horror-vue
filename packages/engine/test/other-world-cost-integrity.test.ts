import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects overlapping physical Clues before offering card 14 payment", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_14", ...deck.filter(id => id !== "encounter_other_world_14")];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.privateState.tokenPoolById.clues = ["clue-0"];
  const before = structuredClone(state);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
  expect(state).toEqual(before);
  expect(rolls).toBe(0);
});

it.each(["accept", "skip"])("rejects a corrupted restored payment before %s", selected => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_14", ...deck.filter(id => id !== "encounter_other_world_14")];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.privateState.tokenPoolById.clues = [];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state));
  restored.privateState.tokenPoolById.clues.push("clue-0");
  const before = structuredClone(restored);
  let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: [selected] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
  expect(restored).toEqual(before);
  expect(rolls).toBe(0);
});
