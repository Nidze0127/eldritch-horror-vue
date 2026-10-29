import { expect, it } from "vitest";
import { baseGameOtherWorldEncounterRules } from "../src/other-world-encounter-rules.js";

it("transcribes The Past 06 with Gate closure before the optional Delay and Spell", () => {
  expect(baseGameOtherWorldEncounterRules.find(card => card.number === 6)?.sections.initial).toEqual({
    kind: "test", skill: "lore", modifier: 0,
    pass: { kind: "sequence", steps: [
      { kind: "effects", effects: [{ kind: "close_encountered_gate" }] },
      { kind: "optional", cost: [{ kind: "delay" }], reward: { kind: "effects", effects: [{ kind: "spell", amount: 1 }] } },
    ] },
    fail: { kind: "test", skill: "will", modifier: 0, pass: { kind: "effects", effects: [] }, fail: { kind: "effects", effects: [{ kind: "sanity", amount: -3 }] } },
  });
});
