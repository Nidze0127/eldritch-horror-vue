import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects duplicated physical Clues before card 02 grants them", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  const id = "encounter_other_world_02";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(card => card !== id)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-0"];
  const before = structuredClone(state);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
  expect(state).toEqual(before);
  expect(rolls).toBe(0);
});


it("rejects a corrupted JSON-restored Clue supply before the owner rerolls", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  content.clues = [{ id: "held", locationId: "arkham" }, { id: "pool", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["held"];
  state.privateState.tokenPoolById.clues = ["pool"];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state));
  restored.privateState.tokenPoolById.clues.push("pool");
  const before = structuredClone(restored);
  let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["die-0"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
  expect(restored).toEqual(before);
  expect(rolls).toBe(0);
});
