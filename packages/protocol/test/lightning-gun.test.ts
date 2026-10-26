import { expect, it } from "vitest";
import { gameCommandSchema } from "../src/index.js";
it("accepts exact Lightning Gun intent and rejects client rule outcomes", () => {
  expect(
    gameCommandSchema.safeParse({
      type: "USE_ARTIFACT_ACTION",
      artifactId: "artifact_lightning_gun",
    }).success,
  ).toBe(true);
  for (const injected of [
    { damage: 0 },
    { healthLoss: 0 },
    { targetIds: [] },
    { actorId: "other" },
  ])
    expect(
      gameCommandSchema.safeParse({
        type: "USE_ARTIFACT_ACTION",
        artifactId: "artifact_lightning_gun",
        ...injected,
      }).success,
    ).toBe(false);
});
