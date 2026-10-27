import { expect, it } from "vitest";
import { gameCommandSchema } from "../src/index.js";

it("accepts explicit optional Silver Key payment intent without client rule outcomes", () => {
  const command = { type: "USE_INVESTIGATOR_ACTION", monsterInstanceId: "target", useSanity: true };
  for (const useSilverKey of [false, true]) expect(gameCommandSchema.safeParse({ ...command, useSilverKey }).success).toBe(true);
  for (const useSilverKey of [0, 1, "true", null, {}, []]) expect(gameCommandSchema.safeParse({ ...command, useSilverKey }).success).toBe(false);
  for (const fields of [{ cluesSpent: 0 }, { discountUsedRound: 1 }, { sourcePlayerId: "other" }]) {
    expect(gameCommandSchema.safeParse({ ...command, useSilverKey: true, ...fields }).success).toBe(false);
  }
});
