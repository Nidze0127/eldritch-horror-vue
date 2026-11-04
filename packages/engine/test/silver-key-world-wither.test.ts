import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("finishes the Silver Key Other World 02 encounter while holding combat-only Wither", () => {
  const { state, content } = keyWorldFixture();
  holdSpell(state, "spell_wither_01");
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const rerolled = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!rerolled.ok) throw new Error(rerolled.error.code);
  expect(rerolled.state.activeTest!.silverKeyRerollUsed).toBe(true);
  expect(rerolled.state.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  let current = JSON.parse(JSON.stringify(rerolled.state)) as typeof state;
  for (let i = 0; current.pendingDecision && i < 4; i++) {
    const result = executeCommand(current, "host", { type: "RESOLVE_DECISION", decisionId: current.pendingDecision.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 6 });
    if (!result.ok) throw new Error(result.error.code);
    current = JSON.parse(JSON.stringify(result.state));
  }
  expect(current.pendingLocationEncounter).toBeUndefined();
  expect(current.activeGateIds).toEqual([]);
  expect(current.otherWorldDiscardIds).toContain("encounter_other_world_02");
  expect(current.privateState.spells!.heldByPlayer.host).toContain("spell_wither_01");
});


it.each(["spell_flesh_ward_01", "spell_instill_bravery_01"])("still blocks remote protective spell %s before drawing", spell => {
  const { state, content } = keyWorldFixture();
  holdSpell(state, spell, "guest");
  const before = structuredClone(state);
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext)).toMatchObject({ ok: false, error: { code: "SPELL_EFFECT_UNSUPPORTED" } });
  expect(state).toEqual(before);
});

it("still blocks an encounter spell before drawing", () => {
  const { state, content } = keyWorldFixture();
  holdSpell(state, "spell_mists_of_releh_01");
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext)).toMatchObject({ ok: false, error: { code: "SPELL_EFFECT_UNSUPPORTED" } });
});
