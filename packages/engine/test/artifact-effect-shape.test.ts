import { expect, it } from "vitest";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";

const ids = ["artifact_ttka_halot", "artifact_ruby_of_rlyeh", "artifact_grotesque_statue"];
it.each(ids)("accepts the exact named Artifact effect %s", id => {
  const node = { kind: "effects", effects: [{ kind: "artifact", id }] };
  expect(parseLocationEncounterInstruction(node)).toEqual(node);
});
it.each([{ amount: 1 }, { trait: "item" }, { extra: undefined }])("rejects named Artifact effects with additional fields %o", extra => {
  const effect = { kind: "artifact", id: "artifact_grotesque_statue", ...extra };
  expect(parseLocationEncounterInstruction({ kind: "sequence", steps: [{ kind: "effects", effects: [effect] }] })).toBeUndefined();
});
