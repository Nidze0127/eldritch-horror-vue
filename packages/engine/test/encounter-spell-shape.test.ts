import { expect, it } from "vitest";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";

it.each([{ trait: "ritual" }, { extra: undefined }, { amount: 1 }])("rejects extra named Spell fields: %o", extra => {
  const effect = { kind: "spell", id: "spell_mists_of_releh", ...extra };
  expect(parseLocationEncounterInstruction({ kind: "sequence", steps: [{ kind: "effects", effects: [effect] }] })).toBeUndefined();
});

it.each([{ kind: "spell", id: "spell_mists_of_releh" }, { kind: "spell", amount: 1 }])("accepts supported Spell shapes: %o", effect => {
  expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toEqual({ kind: "effects", effects: [effect] });
});
