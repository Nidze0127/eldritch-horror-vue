import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyEncounterCheckpointValid } from "../src/silver-key-encounter.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each([null, [null], Array(1), [{ kind: "damage_reaction", offered: { kind: "statue", paymentModes: {} } }]])("rejects a malformed Other World queue without throwing or consuming randomness: %s", queue => {
  const { state, content } = keyWorldFixture();
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const restored = structuredClone(start.state);
  (restored.pendingLocationEncounter as unknown as { queue: unknown }).queue = queue;
  const before = structuredClone(restored);
  let rolls = 0;
  expect(keyEncounterCheckpointValid(restored, content)).toBe(false);
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false);
  expect(restored).toEqual(before);
  expect(rolls).toBe(0);
});
