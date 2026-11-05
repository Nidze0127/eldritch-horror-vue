import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects an Other World encounter before drawing when Norman's unimplemented substitution is available without the Key", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  const before = structuredClone(state);
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(state).toEqual(before);
});

it("rejects a restored non-Key Norman continuation before consuming the decision or RNG", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  const id = "encounter_other_world_06";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
  const drawn = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
  if (!drawn.ok) throw new Error(drawn.error.code);
  const restored = JSON.parse(JSON.stringify(drawn.state));
  restored.players[0].investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  const before = structuredClone(restored); let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["skip"] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_CONTENT_MISSING");
  expect(restored).toEqual(before); expect(rolls).toBe(0);
});
