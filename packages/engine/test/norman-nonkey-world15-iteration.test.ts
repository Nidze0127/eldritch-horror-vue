import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("lets Norman spend Sanity for the optional Yuggoth 15 Clue cost", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const card = "encounter_other_world_15";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const context = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain("accept-norman");
  const paid = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, context);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(paid.state.activeGateIds).toEqual([]);
  expect(paid.state.privateState.deckOrderById.gates).toContain("gate");
  expect(paid.state.otherWorldDiscardIds).toEqual([card]);
});

function setup() {
  const { state, content } = keyWorldFixture();
  const player = state.players[0]!;
  player.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  player.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  player.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const card = "encounter_other_world_15";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  return { state, content, card };
}
const good = (result: ReturnType<typeof executeCommand>) => { if (!result.ok) throw new Error(result.error.code); return result.state; };

it.each([["accept", 1], ["skip", 1], ["accept", 6], ["skip", 6]] as const)("resolves %s with roll %i and conserves physical pieces", (option, die) => {
  const { state, content, card } = setup();
  const ctx = { ...spellContext, rollDie: () => die };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(executeCommand(JSON.parse(JSON.stringify(start)), "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx));
  expect(choice.activeTest!.skill).toBe(option === "accept" ? "lore" : "will");
  expect(choice.pendingDecision!.optionIds).toContain("norman-sanity:0");
  expect(choice.privateState.tokenPoolById["held_clues:host"]).toHaveLength(option === "accept" ? 0 : 1);
  expect(choice.privateState.tokenPoolById.clue_discard ?? []).toHaveLength(option === "accept" ? 1 : 0);
  const done = good(executeCommand(choice, "host", { type: "RESOLVE_DECISION", decisionId: choice.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.activeGateIds).toEqual(die === 6 ? [] : ["gate"]);
  if (die === 6) expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.players[0]!.health).toBe(state.players[0]!.health! - (option === "skip" && die === 1 ? 1 : 0));
  expect((done.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(option === "accept" && die === 1);
});

it.each(["checkpoint", "gate", "queue", "clue"]) ("rejects changed %s before the optional payment", field => {
  const { state, content } = setup();
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  const changed = structuredClone(start);
  if (field === "checkpoint") delete changed.privateState.trishWorldEncounter;
  if (field === "gate") changed.activeGateIds = [];
  if (field === "queue") changed.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  if (field === "clue") changed.privateState.tokenPoolById["held_clues:host"] = [];
  const before = structuredClone(changed); let rolls = 0;
  expect(executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(changed).toEqual(before); expect(rolls).toBe(0);
});

it("rejects changed card content and a peer Trish before drawing", () => {
  for (const field of ["content", "peer"]) {
    const { state, content, card } = setup();
    if (field === "content") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
    else { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
    const before = structuredClone(state); let rolls = 0;
    expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } })).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
    expect(state).toEqual(before); expect(rolls).toBe(0);
  }
});

it("consumes Norman's substitution once before the Lore test", () => {
  const { state, content } = setup();
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  const paid = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, { ...spellContext, rollDie: () => 1 }));
  expect(paid.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(paid.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
  expect(paid.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const done = good(executeCommand(paid, "host", { type: "RESOLVE_DECISION", decisionId: paid.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext));
  expect(done.players[0]!.conditionIds).toContain("condition_hallucinations_01");
  expect(done.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
});

it("rerolls Will with Sanity after declining the cost", () => {
  const { state, content, card } = setup();
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  const will = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, { ...spellContext, rollDie: () => 1 }));
  const rerolled = good(executeCommand(JSON.parse(JSON.stringify(will)), "host", { type: "RESOLVE_DECISION", decisionId: will.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...spellContext, rollDie: () => 6 }));
  expect(rerolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(rerolled.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
  const done = rerolled.pendingDecision ? good(executeCommand(rerolled, "host", { type: "RESOLVE_DECISION", decisionId: rerolled.pendingDecision.id, selectedOptionIds: [] }, content, spellContext)) : rerolled;
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});
