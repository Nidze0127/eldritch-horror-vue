import { expect, it } from "vitest";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";

it.each([
  Object.assign(Object.create({ kind: "clues" }), { amount: -1, extra: true }),
  Object.assign(Object.create({ amount: -1 }), { kind: "clues", extra: true }),
  Object.defineProperty({ amount: -1, extra: true }, "kind", { value: "clues" }),
  Object.defineProperty({ kind: "clues", extra: true }, "amount", { value: -1 }),
])("rejects Clue costs with missing enumerable own fields", effect => {
  expect(parseLocationEncounterInstruction({ kind: "optional", cost: [effect], reward: { kind: "effects", effects: [] } })).toBeUndefined();
});

it.each(["clues", "health", "sanity", "recover_health", "recover_sanity"])("accepts canonical %s effects", kind => {
  const effect = { kind, amount: kind.startsWith("recover") ? 1 : -1 };
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toEqual({ kind: "effects", effects: [effect] });
});
it.each(["health", "sanity", "recover_health", "recover_sanity"])("rejects inherited kind on %s", kind => {
  const effect = Object.assign(Object.create({ kind }), { amount: kind.startsWith("recover") ? 1 : -1, extra: true });
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toBeUndefined();
});

it("rejects an altered Other World 14 Clue cost before drawing or rolling", async () => {
  const { resolveOtherWorldEncounter } = await import("../src/index.js");
  const { keyWorldFixture } = await import("./silver-key-world-fixture.js");
  const { spellContext } = await import("./spell-fixtures.js");
  const { state, content } = keyWorldFixture();
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_14")!;
  const initial = card.sections.initial as { cost: unknown[] };
  initial.cost[0] = Object.assign(Object.create({ kind: "clues" }), { amount: -1, extra: true });
  state.privateState.deckOrderById["encounter:other_world"] = [card.id, ...content.otherWorldEncounterIds!.filter(id => id !== card.id)];
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(rolls).toBe(0); expect(state).toEqual(before);
});
