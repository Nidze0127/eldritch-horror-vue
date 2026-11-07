import { expect, it } from "vitest";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects extra Doom advance fields", () => {
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [{ kind: "doom_advance", amount: 1, extra: true }] })).toBeUndefined();
});
it("accepts the canonical Doom advance", () => {
  const node = { kind: "effects", effects: [{ kind: "doom_advance", amount: 1 }] };
  expect(parseLocationEncounterInstruction(node)).toEqual(node);
});
it("rejects altered Lost Carcosa before drawing", () => {
  const { state, content } = keyWorldFixture();
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_04")!;
  const initial = card.sections.initial as { fail: { fail: { effects: Array<Record<string, unknown>> } } };
  initial.fail.fail.effects[0]!.extra = true;
  state.privateState.deckOrderById["encounter:other_world"] = [card.id, ...content.otherWorldEncounterIds!.filter(id => id !== card.id)];
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each([
  Object.assign(Object.create({ kind: "doom_advance" }), { amount: 1, extra: true }),
  Object.assign(Object.create({ amount: 1 }), { kind: "doom_advance", extra: true }),
  Object.defineProperty({ amount: 1, extra: true }, "kind", { value: "doom_advance" }),
  Object.defineProperty({ kind: "doom_advance", extra: true }, "amount", { value: 1 }),
])("rejects missing enumerable own Doom fields: %o", effect => {
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toBeUndefined();
});
