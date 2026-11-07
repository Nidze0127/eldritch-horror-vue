import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

function fixture() {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  return { state, content, card, sword };
}
function good(r: ReturnType<typeof executeCommand>) { if (!r.ok) throw new Error(r.error.code); return r.state; }

it("renews the Key reroll for the second test and returns the Gate", () => {
  const { state, content, card } = fixture();
  const choose = (s: typeof state, ids: string[], die: number) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => die }));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  current = choose(current, ["silver-key-reroll:0"], 6);
  current = choose(current, [], 1);
  expect(current.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  current = choose(current, ["silver-key-reroll:0"], 6);
  current = choose(current, [], 6);
  expect(current.activeGateIds).toEqual([]);
  expect(current.privateState.deckOrderById.gates).toContain("gate");
  expect(current.otherWorldDiscardIds).toEqual([card]);
  expect(current.players[0]!.clues).toBe(1);
  expect(current.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
});

it("spends Norman's Sanity once and preserves the physical Clue on the failed branch", () => {
  const { state, content, card } = fixture();
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choose = (s: typeof state, ids: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  current = choose(current, ["norman-sanity:0"]);
  current = choose(current, []);
  expect(current.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  current = choose(current, []);
  expect(current.players[0]!.sanity).toBe(state.players[0]!.sanity - 4);
  expect(current.players[0]!.clues).toBe(1);
  expect(current.activeGateIds).toEqual(["gate"]);
  expect(current.otherWorldDiscardIds).toEqual([card]);
});

it.each(["gate", "clue", "sword", "checkpoint", "usage"])("rejects altered %s before Norman's reroll", field => {
  const { state, content, sword } = fixture();
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const altered = structuredClone(start);
  if (field === "gate") altered.activeGateIds = [];
  if (field === "clue") altered.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "sword") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== sword);
  if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
  if (field === "usage") altered.privateState.investigatorAbilityUsage!.normanClueSubstitutions = [{ playerId: "host", investigatorId: "norman_withers", round: 1 }];
  const before = structuredClone(altered); let rolls = 0;
  const result = executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(altered).toEqual(before); expect(rolls).toBe(0);
});

it.each(["die-0", "silver-key-discount:0"])("pays %s while retaining the other source", option => {
  const { state, content } = fixture();
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const after = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx));
  expect(after.players[0]!.clues).toBe(option === "die-0" ? 0 : 1);
  expect(after.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "die-0" ? ["clue-0"] : []);
  expect(after.privateState.silverKey!.discountUsedRound).toBe(option === "die-0" ? undefined : 1);
});

it("cannot spend the last Sanity and applies the delayed branch", () => {
  const { state, content, card } = fixture();
  state.players[0]!.sanity = 1;
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  expect(start.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const second = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 }));
  let done = good(executeCommand(second, "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext));
  if (done.pendingDecision) done = good(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: done.pendingDecision.id, selectedOptionIds: ["accept"] }, content, spellContext));
  expect(done.players[0]!.delayed).toBe(true);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("offers the free Key reroll without any Clues", () => {
  const { state, content } = fixture();
  state.players[0]!.clues = 0;
  state.privateState.tokenPoolById["held_clues:host"] = [];
  state.privateState.tokenPoolById.clues = ["clue-0"];
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const after = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, { ...spellContext, rollDie: () => 6 }));
  expect(after.activeTest!.dice[0]).toBe(6);
  expect(after.players[0]!.clues).toBe(0);
});

it("resolves lethal failed Lore through the defeat lifecycle", () => {
  const { state, content } = fixture();
  state.players[0]!.sanity = 2;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const second = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const result = executeCommand(second, "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  expect(result.ok).toBe(true);
  if (result.ok) expect(result.state.players[0]!.defeated).toBe(true);
});
