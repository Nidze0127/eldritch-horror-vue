import { expect, it } from "vitest";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";

it.each(["health", "sanity", "recover_health", "recover_sanity"])("rejects unsupported extra fields on %s effects", kind => {
  const amount = kind.startsWith("recover") ? 1 : -1;
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [{ kind, amount, condition: "conditional" }] })).toBeUndefined();
});

it.each(["health", "sanity", "recover_health", "recover_sanity"])("accepts modeled %s effects", kind => {
  const instruction = { kind: "effects", effects: [{ kind, amount: kind.startsWith("recover") ? 1 : -1 }] };
  expect(parseLocationEncounterInstruction(instruction)).toEqual(instruction);
});

it("rejects altered Other World loss before drawing or rolling", async () => {
  const { keyWorldFixture } = await import("./silver-key-world-fixture.js");
  const { resolveOtherWorldEncounter } = await import("../src/index.js");
  const { spellContext } = await import("./spell-fixtures.js");
  const { state, content } = keyWorldFixture();
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters);
  const card = content.otherWorldEncounters!.find(card => card.id === "encounter_other_world_02")!;
  card.sections.initial = { kind: "test", skill: "will", modifier: 0, pass: { kind: "effects", effects: [] }, fail: { kind: "effects", effects: [{ kind: "sanity", amount: -1, perSuccess: true }] } } as typeof card.sections.initial;
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});

it.each(["health", "sanity"])("rejects an unsupported field in optional %s payment", kind => {
  expect(parseLocationEncounterInstruction({ kind: "optional", cost: [{ kind, amount: -1, perSuccess: true }], reward: { kind: "effects", effects: [] } })).toBeUndefined();
});

it("admits the unaltered Other World card with Silver Key", async () => {
  const { keyWorldFixture } = await import("./silver-key-world-fixture.js");
  const { resolveOtherWorldEncounter } = await import("../src/index.js");
  const { spellContext } = await import("./spell-fixtures.js");
  const { state, content } = keyWorldFixture();
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }).ok).toBe(true);
});