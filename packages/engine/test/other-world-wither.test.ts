import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("finishes a non-Key Other World test with Wither and a held Clue", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  content.clues = [{ id: "clue", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue"];
  holdSpell(state, "spell_wither_01");
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision).toBeDefined();
  const paid = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["die-0"] }, content, { ...spellContext, rollDie: () => 1 });
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.events).toContainEqual(expect.objectContaining({ type: "CLUE_SPENT_FOR_REROLL", playerId: "host", dieIndex: 0 }));
  let current = JSON.parse(JSON.stringify(paid.state)) as typeof state;
  for (let i = 0; current.pendingDecision && i < 4; i++) {
    const result = executeCommand(current, "host", { type: "RESOLVE_DECISION", decisionId: current.pendingDecision.id, selectedOptionIds: [] }, content, spellContext);
    if (!result.ok) throw new Error(result.error.code);
    current = JSON.parse(JSON.stringify(result.state));
  }
  expect(current.pendingLocationEncounter).toBeUndefined();
  expect(current.activeGateIds).toEqual([]);
  expect(current.otherWorldDiscardIds).toContain("encounter_other_world_02");
});


it("keeps Wither blocked when a future nested ambush is queued", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  content.clues = [{ id: "clue", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue"];
  holdSpell(state, "spell_wither_01");
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!start.ok) throw new Error(start.error.code);
  const restored = structuredClone(start.state);
  const empty = { kind: "effects" as const, effects: [] };
  restored.pendingLocationEncounter!.queue.push({ kind: "sequence", steps: [{ kind: "ambush", monsterId: "monster_deep_one", defeated: empty, notDefeated: empty }] });
  const before = structuredClone(restored); let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: ["die-0"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "SPELL_EFFECT_UNSUPPORTED" } });
  expect(rolls).toBe(0); expect(restored).toEqual(before);
});

