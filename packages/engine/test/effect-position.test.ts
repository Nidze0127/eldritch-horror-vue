import { expect, it } from "vitest";
import { validEffectPosition } from "../src/effect-position.js";

it("accepts the default, every existing step and the exact end", () => {
  for (const index of [undefined, 0, 1, 2]) expect(validEffectPosition(["a", "b"], index)).toBe(true);
  expect(validEffectPosition([], 0)).toBe(true);
  expect(validEffectPosition([], 1)).toBe(false);
});

it("rejects missing steps inside a sequence", () => {
  expect(validEffectPosition(new Array(2), 1)).toBe(false);
  expect(validEffectPosition([null], 0)).toBe(false);
});
