import { expect, it } from "vitest";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each([
  { kind: "delay", amount: 2 },
  { kind: "condition", condition: "amnesia", amount: 2 },
  Object.assign(Object.create({ kind: "delay" }), { extra: true }),
  Object.assign(Object.create({ kind: "condition" }), { condition: "amnesia", extra: true }),
])("rejects unsupported delay or condition fields: %o", effect => {
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toBeUndefined();
});

it.each([{ kind: "delay" }, { kind: "condition", condition: "amnesia" }])("accepts canonical effect: %o", effect => {
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toEqual({ kind: "effects", effects: [effect] });
});

it("rejects non-enumerable required fields paired with an extra field", () => {
  const effect = Object.defineProperty({ extra: true }, "kind", { value: "delay" });
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toBeUndefined();
});

it.each([{ kind: "delay", amount: 2 }, { kind: "condition", condition: "amnesia", amount: 2 }])("rejects altered Other World effect before drawing: %o", effect => {
  const { state, content } = keyWorldFixture();
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_02")!;
  card.sections.initial = { kind: "test", skill: "will", modifier: 0, pass: { kind: "effects", effects: [effect] }, fail: { kind: "effects", effects: [] } };
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});
