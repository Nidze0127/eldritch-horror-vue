import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects extra fields in the Other World test before drawing", () => {
  const { state, content } = keyWorldFixture();
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_02")!;
  card.sections.initial = { ...(card.sections.initial as object), unexplained: 1 };
  let rolls = 0;
  const before = structuredClone(state);
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});

it("rejects a changed test after JSON restoration before continuing", () => {
  const { state, content } = keyWorldFixture();
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state)) as typeof state;
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_02")!;
  (card.sections.initial as Record<string, unknown>).unexplained = 1;
  const before = structuredClone(restored); let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_CONTENT_MISSING");
  expect(rolls).toBe(0); expect(restored).toEqual(before);
});
