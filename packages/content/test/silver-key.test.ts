import { expect, it } from "vitest";
import { baseGameArtifacts, validateArtifactContent } from "../src/artifacts.js";

it("transcribes both Silver Key abilities without promoting card readiness", () => {
  const card = baseGameArtifacts.find(card => card.id === "artifact_the_silver_key")!;
  expect(card.traits).toEqual(["item", "magical"]);
  expect(card.engineEffects).toEqual([{ type: "clue_discount_and_other_world_reroll", clueDiscount: 1, rerollDice: 1 }]);
  expect(card.rulesStatus).toBe("transcribed_pending_execution");
  expect(() => validateArtifactContent(baseGameArtifacts)).not.toThrow();
});
