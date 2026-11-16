import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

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
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = player.locationId;
  player.skillImprovements.will = 2;
  return { state, content, card };
}
const good = (result: ReturnType<typeof executeCommand>) => { if (!result.ok) throw new Error(result.error.code); return result.state; };

it("requires peer Trish consent before Norman spends Sanity on a Will reroll", () => {
  const { state, content, card } = setup();
  const fail = { ...spellContext, rollDie: () => 1 };
  const success = { ...spellContext, rollDie: () => 6 };
  const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const test = good(choose(start, "host", ["skip"]));
  const consent = good(choose(test, "host", ["trish-norman:0:1"]));
  expect(consent.pendingDecision!.playerId).toBe("guest");
  expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(choose(consent, "host", ["allow"]).ok).toBe(false);
  const approved = good(choose(JSON.parse(JSON.stringify(consent)), "guest", ["allow"]));
  const rolled = good(choose(approved, "host", ["trish-norman:0:1"], success));
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  const done = rolled.pendingDecision ? good(choose(rolled, "host", [], success)) : rolled;
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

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


it.each(["allow", "decline"])("uses %s peer consent with the correct dice and physical Clue", answer => {
  const { state, content } = setup();
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const choose = (s: typeof state, actor: string, options: string[], ctx = fail) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const test = good(choose(start, "host", ["skip"]));
  const consent = good(choose(test, "host", ["trish-clue:0:1"]));
  expect(consent.players[0]!.clues).toBe(1);
  for (const field of ["checkpoint", "gate", "queue", "clue", "peer"]) {
    const changed = structuredClone(consent);
    if (field === "checkpoint") delete changed.privateState.trishWorldEncounter;
    if (field === "gate") changed.activeGateIds = [];
    if (field === "queue") changed.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "clue") changed.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "peer") changed.players[1]!.locationId = "rome";
    const before = structuredClone(changed); let rolls = 0;
    expect(choose(changed, "guest", ["allow"], { ...fail, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(changed).toEqual(before); expect(rolls).toBe(0);
  }
  const approved = good(choose(JSON.parse(JSON.stringify(consent)), "guest", [answer]));
  const rolled = good(choose(approved, "host", [answer === "allow" ? "trish-clue:0:1" : "die-0"], success));
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
  expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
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
