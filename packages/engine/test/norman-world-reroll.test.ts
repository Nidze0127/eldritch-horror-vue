import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult, type GameState } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
function good(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }
function fixture() {
  const f = keyWorldFixture(); f.state.players[0]!.investigatorId = "norman_withers";
  f.content.investigators = { ...f.content.investigators, norman_withers: f.content.investigators.mark_harrigan! };
  return f;
}
function choose(s: GameState, content: ReturnType<typeof fixture>["content"], option: string, actor = "host") {
  return executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, content, { ...spellContext, rollDie: () => 1 });
}
it("offers zero-Clue Norman Sanity separately from both Key choices, spending only Sanity once", () => {
  const { state, content } = fixture();
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  expect(pending.pendingDecision!.optionIds).toContain("norman-sanity:0");
  expect(pending.pendingDecision!.optionIds).toContain("silver-key-discount:0");
  expect(pending.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const result = choose(pending, content, "norman-sanity:0"), paid = good(result);
  expect(paid.players[0]!.sanity).toBe(6); expect(paid.players[0]!.clues).toBe(0);
  expect(paid.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toEqual([{ playerId: "host", investigatorId: "norman_withers", round: 1 }]);
  expect(paid.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(paid.activeTest!.silverKeyRerollUsed).toBeUndefined();
  expect(paid.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  if (result.ok) expect(result.events).toContainEqual({ type: "SANITY_SPENT_FOR_REROLL", testId: pending.activeTest!.id, playerId: "host", dieIndex: 0, amount: 1 });
  expect(choose(paid, content, "norman-sanity:0").ok).toBe(false);
  expect(choose(pending, content, "norman-sanity:0", "guest").ok).toBe(false);
});
it.each(["sanity", "usage", "seal", "gate"])("rejects restored %s corruption without RNG or mutation", field => {
  const { state, content } = fixture();
  const s = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  if (field === "sanity") s.players[0]!.sanity = 5;
  if (field === "usage") delete s.privateState.investigatorAbilityUsage;
  if (field === "seal") delete s.privateState.silverKeyEncounter;
  if (field === "gate") s.activeGateIds = [];
  const before = structuredClone(s); let rolls = 0;
  expect(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(s).toEqual(before); expect(rolls).toBe(0);
});

it.each(["silver-key-discount:0", "silver-key-reroll:0"])("keeps Norman available after %s", option => {
  const { state, content } = fixture();
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  const paid = good(choose(pending, content, option));
  expect(paid.players[0]!.sanity).toBe(7);
  expect(paid.pendingDecision!.optionIds).toContain("norman-sanity:0");
});
it.each(["low-sanity", "used"])("does not offer unavailable substitution: %s", boundary => {
  const { state, content } = fixture();
  if (boundary === "low-sanity") state.players[0]!.sanity = 1;
  else { state.privateState.investigatorAbilityUsageVersion = 1; state.privateState.investigatorAbilityUsage = { schemaVersion: 1, normanClueSubstitutions: [{ playerId: "host", investigatorId: "norman_withers", round: 1 }] }; }
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  expect(pending.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
});
it("rolls back a failed reroll and preserves Gate and physical Clues", () => {
  const { state, content } = fixture();
  const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  const before = structuredClone(pending);
  const bad = executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...spellContext, rollDie: () => { throw new Error("no dice"); } });
  expect(bad.ok).toBe(false); expect(pending).toEqual(before);
  let s = good(executeCommand(pending, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, spellContext));
  for (let n = 0; s.pendingDecision && n < 10; n++) s = good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision.id, selectedOptionIds: [] }, content, spellContext));
  expect(s.activeGateIds).toEqual([]);
  expect(s.otherWorldDiscardIds).toEqual(["encounter_other_world_02"]);
  expect(s.privateState.tokenPoolById["held_clues:host"]).toEqual([]);
  expect(s.privateState.silverKeyEncounter).toBeUndefined();
});
it.each(["missing", "future"])("rejects malformed Norman usage before draw: %s", mode => {
  const { state, content } = fixture();
  state.privateState.investigatorAbilityUsageVersion = 1;
  if (mode === "future") state.privateState.investigatorAbilityUsage = { schemaVersion: 1, normanClueSubstitutions: [{ playerId: "host", investigatorId: "norman_withers", round: 2 }] };
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(state).toEqual(before);
});
