import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyEncounterCheckpointValid, sealKeyEncounterResult } from "../src/silver-key-encounter.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each([
  { field: "options", value: {} },
  { field: "options", value: [null] },
  { field: "options", value: Array(1) },
  { field: "peer", value: { version: 1, peerId: "guest", requested: {} } },
  { field: "peer", value: { version: 1, peerId: "guest", approved: 3 } },
])("rejects malformed checkpoint evidence without mutation or RNG: $field $value", ({ field, value }) => {
  const { state, content } = keyWorldFixture();
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const restored = structuredClone(start.state);
  if (field === "options") (restored.pendingDecision as unknown as { optionIds: unknown }).optionIds = value;
  else (restored.pendingLocationEncounter as unknown as { trishPeer: unknown }).trishPeer = value;
  const before = structuredClone(restored);
  let rolls = 0;
  expect(keyEncounterCheckpointValid(restored, content)).toBe(false);
  expect(sealKeyEncounterResult({ ...start, state: restored }, content).ok).toBe(false);
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false);
  expect(restored).toEqual(before);
  expect(rolls).toBe(0);
});
