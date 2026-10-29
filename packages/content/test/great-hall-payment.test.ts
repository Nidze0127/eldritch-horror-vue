import { expect, it } from "vitest";
import { baseGameOtherWorldEncounterRules } from "../src/other-world-encounter-rules.js";

it("models Great Hall's Clue payment as optional before Sanity loss", () => {
  const card = baseGameOtherWorldEncounterRules.find(item => item.number === 1)!;
  expect(card.sections.initial).toMatchObject({ kind: "test", fail: {
    kind: "optional", cost: [{ kind: "clues", amount: -1 }],
    reward: { kind: "effects", effects: [] },
    decline: { kind: "effects", effects: [{ kind: "sanity", amount: -3 }] },
  } });
});
