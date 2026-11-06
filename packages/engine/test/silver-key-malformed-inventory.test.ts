import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyEncounterCheckpointValid, sealKeyEncounterResult } from "../src/silver-key-encounter.js";
import { trishWorldCheckpointValid } from "../src/trish-world-checkpoint.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each([{}, null, [1], Array(1)])("rejects malformed artifact inventory without mutation or RNG: %s", value => {
  const { state, content } = keyWorldFixture();
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!result.ok) throw new Error(result.error.code);
  const restored = structuredClone(result.state);
  (restored.players[0] as unknown as { artifactIds: unknown }).artifactIds = value;
  const before = structuredClone(restored);
  let rolls = 0;
  expect(keyEncounterCheckpointValid(restored, content)).toBe(false);
  expect(sealKeyEncounterResult({ ...result, state: restored }, content).ok).toBe(false);
  expect(executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(restored).toEqual(before);
  expect(rolls).toBe(0);
  delete restored.privateState.silverKeyEncounter;
  delete restored.pendingLocationEncounter!.silverKeyCheckpointRequired;
  restored.players[0]!.investigatorId = "norman_withers";
  expect(trishWorldCheckpointValid(restored, content)).toBe(false);
});
