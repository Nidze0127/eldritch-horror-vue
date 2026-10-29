import { expect, it } from "vitest";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

const spell = { kind: "effects", effects: [{ kind: "spell", amount: 1 }] };
const delay = { kind: "effects", effects: [{ kind: "delay" }] };
const test = { kind: "test", skill: "influence", modifier: -1, pass: { kind: "effects", effects: [{ kind: "close_encountered_gate" }] }, fail: delay };
it.each([
  { kind: "sequence", steps: [spell, test] },
  { kind: "effects", effects: [{ kind: "spell", amount: 1 }, { kind: "delay" }] },
  { kind: "sequence", steps: [{ kind: "choice", options: [spell, delay] }, test] },
])("rejects nonterminal Spell gain before drawing: $kind", initial => {
  const { state, content } = keyWorldFixture();
  content.otherWorldEncounters = content.otherWorldEncounters!.map(card => card.id === "encounter_other_world_02" ? { ...card, sections: { initial } } : card);
  const before = structuredClone(state); let calls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { calls++; return 6; }, shuffle: <T>(items: T[]) => { calls++; return items; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(state).toEqual(before); expect(calls).toBe(0);
});
