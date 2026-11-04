import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects an unknown field on a sequence node before the Other World draw", () => {
  const { state, content } = keyWorldFixture();
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_02")!;
  const root = card.sections.initial as { pass: { steps: Record<string, unknown>[]; unexplained?: boolean } };
  root.pass.unexplained = true;
  const before = structuredClone(state);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});

it("rejects changed sequence after JSON restoration", () => {
  const { state, content } = keyWorldFixture();
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state)) as typeof state;
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_02")!;
  const root = card.sections.initial as { pass: { steps: Record<string, unknown>[]; unexplained?: boolean } };
  root.pass.unexplained = true;
  const before = structuredClone(restored);
  let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_CONTENT_MISSING");
  expect(rolls).toBe(0);
  expect(restored).toEqual(before);
});




it("rejects unmodeled choice fields while preserving canonical choices", async () => {
  const { parseLocationEncounterInstruction } = await import("../src/encounter-instructions.js");
  const choice = { kind: "choice", options: [{ kind: "effects", effects: [] }] };
  expect(parseLocationEncounterInstruction(choice)).toEqual(choice);
  expect(parseLocationEncounterInstruction({ ...choice, unexplained: true })).toBeUndefined();
});
