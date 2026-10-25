import { expect, it } from "vitest";
import { gameCommandSchema } from "../src/index.js";
it("accepts a complete 33-Item base-game delivery but bounds malformed oversized input", () => {
 const command = {type:"RESOLVE_DECISION",decisionId:"delivery-items",selectedOptionIds:Array.from({length:33},(_,i)=>`item-${i}`)};
 expect(gameCommandSchema.safeParse(command).success).toBe(true);
 expect(gameCommandSchema.safeParse({...command,selectedOptionIds:Array.from({length:55},(_,i)=>`item-${i}`)}).success).toBe(false);
});
