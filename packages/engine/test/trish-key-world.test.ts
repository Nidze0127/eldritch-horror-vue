import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets a Key owner near Trish spend one physical Clue to reroll two dice in an Other World test", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  expect(initial.ok).toBe(true);
  if (!initial.ok) return;
  const restored = JSON.parse(JSON.stringify(initial.state));
  expect(restored.pendingDecision.optionIds).toContain("trish-clue:0:1");
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...spellContext, rollDie: () => 6 });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.state.activeTest?.dice.slice(0, 2)).toEqual([6, 6]);
  expect(result.state.players[0]!.clues).toBe(0);
  expect(result.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
});

it("offers Trish's two-die reroll for the zero-Clue Key discount, only once per round", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const decision = initial.state.pendingDecision!;
  expect(decision.optionIds).toContain("trish-key:0:1");
  const result = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: decision.id, selectedOptionIds: ["trish-key:0:1"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.activeTest?.dice.slice(0, 2)).toEqual([6, 6]);
  expect(result.state.pendingDecision?.optionIds).not.toContain("trish-key:0:1");
  expect(result.state.pendingDecision?.optionIds).toContain("silver-key-reroll:0");
});

it("rejects a changed Trish or Gate after JSON restoration before rolling", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  for (const mutate of [(s: typeof state) => { s.players[1]!.locationId = "london"; }, (s: typeof state) => { s.activeGateIds = []; }]) {
    const restored = JSON.parse(JSON.stringify(initial.state)) as typeof state;
    mutate(restored);
    const before = structuredClone(restored);
    let rolls = 0;
    const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
    expect(result.ok).toBe(false);
    expect(restored).toEqual(before);
    expect(rolls).toBe(0);
  }
});

it("rolls back the random transaction when the second Trish die fails", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const before = structuredClone(initial.state);
  let rolled = 0, rolledBack = false;
  const result = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: initial.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, { ...spellContext, rollDie: () => { if (++rolled === 2) throw new Error("exhausted"); return 6; }, checkpoint: () => ({ commit: () => {}, rollback: () => { rolledBack = true; } }) });
  expect(result).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
  expect(rolledBack).toBe(true);
  expect(initial.state).toEqual(before);
});

it("reports the intermediate success count for each rerolled die", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const result = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: initial.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.events.filter(e => e.type === "TEST_DIE_REROLLED").map(e => e.type === "TEST_DIE_REROLLED" && e.successes)).toEqual([1, 2]);
});

it("keeps the ordinary single-die choices when the test has only one die", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.investigators = structuredClone(content.investigators);
  content.investigators.mark_harrigan!.skills.will = 1;
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  expect(initial.state.activeTest!.dice).toHaveLength(1);
  expect(initial.state.pendingDecision!.optionIds).toContain("silver-key-discount:0");
  expect(initial.state.pendingDecision!.optionIds.some(id => id.startsWith("trish-"))).toBe(false);
});

it("rejects replay and overlapping physical Clues before spending or rolling", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const decisionId = initial.state.pendingDecision!.id;
  const result = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!result.ok) throw new Error(result.error.code);
  const replay = executeCommand(result.state, "host", { type: "RESOLVE_DECISION", decisionId, selectedOptionIds: ["trish-clue:0:1"] }, content, spellContext);
  expect(replay.ok).toBe(false);
  const invalid = structuredClone(initial.state);
  invalid.privateState.tokenPoolById.clues = ["clue-0"];
  const before = structuredClone(invalid);
  let rolls = 0;
  const rejected = executeCommand(invalid, "host", { type: "RESOLVE_DECISION", decisionId, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(rejected.ok).toBe(false);
  expect(invalid).toEqual(before);
  expect(rolls).toBe(0);
});

it("keeps Norman with Key and Trish guarded before drawing or rolling", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const before = structuredClone(state);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(state).toEqual(before);
  expect(rolls).toBe(0);
});
