import { expect, it } from "vitest";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects unsupported Gate closure conditions", () => {
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [{ kind: "close_encountered_gate", cost: { kind: "clues", amount: -1 } }] })).toBeUndefined();
});

it("accepts the modeled Gate closure", () => {
  const instruction = { kind: "effects", effects: [{ kind: "close_encountered_gate" }] };
  expect(parseLocationEncounterInstruction(instruction)).toEqual(instruction);
});

it("rejects altered Gate closure before drawing or rolling", () => {
  const { state, content } = keyWorldFixture();
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_02")!;
  card.sections.initial = { kind: "test", skill: "will", modifier: 0, pass: { kind: "effects", effects: [{ kind: "close_encountered_gate", cost: { kind: "clues", amount: -1 } }] }, fail: { kind: "effects", effects: [] } };
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});

it("rejects inherited Gate kind with an unsupported own field", () => {
  const effect: unknown = Object.assign(Object.create({ kind: "close_encountered_gate" }), { cost: 1 });
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toBeUndefined();
});
