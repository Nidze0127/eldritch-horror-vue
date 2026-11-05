import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_03";
function fixture() {
  const f = keyWorldFixture();
  f.state.players[0]!.artifactIds!.push(sword);
  f.state.privateState.deckOrderById.artifacts = f.state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  f.state.privateState.deckOrderById["encounter:other_world"] = [card, ...f.content.otherWorldEncounterIds!.filter(id => id !== card)];
  f.content.clues = [{ id: "clue-0", locationId: "arkham" }];
  f.state.privateState.tokenPoolById.clues = ["clue-0"];
  f.content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  f.state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  return f;
}
function good(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }

it("closes the Gate before the nested Will test without applying the combat Sword bonus", () => {
  const { state, content } = fixture();
  const ctx = { ...spellContext, rollDie: () => 6 };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const nested = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(nested.activeGateIds).toEqual([]);
  expect(nested.activeTest!.skill).toBe("will");
  expect(nested.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.will);
  const done = good(executeCommand(JSON.parse(JSON.stringify(nested)), "host", { type: "RESOLVE_DECISION", decisionId: nested.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.players[0]!.clues).toBe(1);
  expect(done.players[0]!.artifactIds).toContain(sword);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("uses the Key reroll after Gate closure and awards the physical Clue once", () => {
  const { state, content } = fixture();
  let die = 6;
  const ctx = { ...spellContext, rollDie: () => die };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  die = 1;
  const nested = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(nested.activeGateIds).toEqual([]);
  expect(nested.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  die = 6;
  const rerolled = good(executeCommand(JSON.parse(JSON.stringify(nested)), "host", { type: "RESOLVE_DECISION", decisionId: nested.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, ctx));
  expect(rerolled.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  const done = good(executeCommand(rerolled, "host", { type: "RESOLVE_DECISION", decisionId: rerolled.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.privateState.deckOrderById.gates).toEqual(["gate"]);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["accept", "accept-silver-key", "skip"])("resolves the failure branch with %s", option => {
  const { state, content } = fixture();
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById.clues = [];
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const cost = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(cost.pendingDecision!.optionIds).toEqual(["accept", "accept-silver-key", "skip"]);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: cost.pendingDecision!.id, selectedOptionIds: [option] };
  expect(executeCommand(cost, "guest", command, content, ctx).ok).toBe(false);
  const done = good(executeCommand(JSON.parse(JSON.stringify(cost)), "host", command, content, ctx));
  expect(done.players[0]!.clues).toBe(option === "accept" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "accept" ? ["clue-0"] : []);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(option === "accept-silver-key" ? 1 : undefined);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (option === "skip" ? 2 : 0));
  expect(done.players[0]!.conditionIds ?? []).toEqual(option === "skip" ? ["condition_paranoia_01"] : []);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["duplicate", "definition", "tree"])("rejects changed %s before the draw", field => {
  const { state, content } = fixture();
  if (field === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (field === "definition") content.artifacts = content.artifacts!.map(c => c.id === sword ? { ...c, engineEffects: [] } : c);
  if (field === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each(["sword", "gate", "clues", "checkpoint"])("rejects a changed %s before a restored choice", field => {
  const { state, content } = fixture();
  const ctx = { ...spellContext, rollDie: () => 1 };
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  if (field === "sword") pending.players[0]!.artifactIds = ["artifact_the_silver_key"];
  if (field === "gate") pending.activeGateIds = [];
  if (field === "clues") pending.privateState.tokenPoolById.clues = [];
  if (field === "checkpoint") delete pending.privateState.silverKeyEncounter;
  const before = structuredClone(pending); let rolls = 0;
  const result = executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [] }, content, { ...ctx, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(pending).toEqual(before);
});
