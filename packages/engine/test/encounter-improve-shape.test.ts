import { expect, it } from "vitest";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";

it.each([{ amount: 2 }, { amount: 1 }, { extra: undefined }])("rejects additional printed improvement fields: %o", extra => {
  const effect = { kind: "improve", skill: "will", ...extra };
  expect(parseLocationEncounterInstruction({ kind: "sequence", steps: [{ kind: "effects", effects: [effect] }] })).toBeUndefined();
});

it.each(["will", "chosen"])("accepts the supported printed improvement for %s", skill => {
  const instruction = { kind: "effects", effects: [{ kind: "improve", skill }] };
  expect(parseLocationEncounterInstruction(instruction)).toEqual(instruction);
});
