import { expect, it } from "vitest";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each([['"target":"item"', '"target":"item","amount":2'], ['"kind":"health","amount":-1', '"kind":"health","amount":-1,"extra":true']])("rejects extended Dreamlands effects before drawing or rolling", (original, extended) => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_21";
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const rule = content.otherWorldEncounters.find(c => c.id === card)!;
  rule.sections.initial = JSON.parse(JSON.stringify(rule.sections.initial).replace(original, extended));
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});
