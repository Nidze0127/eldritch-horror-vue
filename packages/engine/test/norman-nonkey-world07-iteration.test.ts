import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

function setup() {
  const fixture = keyWorldFixture();
  const state = fixture.state, content = structuredClone(fixture.content);
  const player = state.players[0]!;
  player.investigatorId = "norman_withers";
  player.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  player.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const card = "encounter_other_world_07";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  return { state, content, player, card };
}
const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
const choose = (state: ReturnType<typeof setup>["state"], content: ReturnType<typeof setup>["content"], options: string[], die = 1) => executeCommand(state, "host", { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });

it("lets Norman without the Key use Sanity on Dreamlands 07 while preserving the held-Clue pool", () => {
  const { state, content, player } = setup();
  const fail = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, fail);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.activeTest!.dicePool).toBe(content.investigators.norman_withers!.skills.will);
  expect(start.state.pendingDecision!.optionIds).toContain("norman-sanity:0");
  const reroll = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...spellContext, rollDie: () => 6 });
  if (!reroll.ok) throw new Error(reroll.error.code);
  expect(reroll.state.players[0]!.sanity).toBe(player.sanity - 1);
  expect(reroll.state.activeTest!.dicePool).toBe(start.state.activeTest!.dicePool);
  expect(reroll.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
});


it.each([[1, 1], [6, 1], [6, 6]] as const)("resolves Will %i and Strength %i with physical Gate lifecycle", (will, strength) => {
  const { state, content, card } = setup();
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => will }));
  const next = good(choose(start, content, [], strength));
  const done = next.pendingDecision ? good(choose(next, content, [], strength)) : next;
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.activeGateIds).toEqual(will === 6 && strength === 6 ? [] : ["gate"]);
  if (will === 6 && strength === 6) expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(!!done.players[0]!.delayed).toBe(will === 1 || strength === 1);
  expect(done.players[0]!.health).toBe(state.players[0]!.health - (will === 6 && strength === 1 ? 2 : 0));
  expect((done.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(will === 1);
});

it("spends a physical Clue without shrinking the rolled Will pool", () => {
  const { state, content } = setup();
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const rolled = good(choose(start, content, ["die-0"], 6));
  expect(rolled.activeTest!.dicePool).toBe(start.activeTest!.dicePool);
  expect(rolled.activeTest!.dice).toHaveLength(start.activeTest!.dice.length);
  expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(rolled.players[0]!.clues).toBe(0);
});

it.each(["checkpoint", "gate", "queue", "clue"])("rejects changed %s before reroll", field => {
  const { state, content } = setup();
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const changed = structuredClone(start);
  if (field === "checkpoint") delete changed.privateState.trishWorldEncounter;
  if (field === "gate") changed.activeGateIds = [];
  if (field === "queue") changed.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  if (field === "clue") changed.privateState.tokenPoolById["held_clues:host"] = [];
  const before = structuredClone(changed); let rolls = 0;
  const result = executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(0);
});

it("rejects a changed Dreamlands tree before rolling", () => {
  const { state, content, card } = setup();
  content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(rolls).toBe(0);
});


it("keeps non-Key Norman with peer Trish unsupported on Dreamlands 07", () => {
  const { state, content } = setup();
  state.players[1]!.investigatorId = "trish_scarborough";
  content.investigators.trish_scarborough = baseGameInvestigators.find(i => i.id === "trish_scarborough")!;
  state.players[1]!.locationId = state.players[0]!.locationId;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
});

it("does not offer Norman Sanity again on Strength after using it on Will", () => {
  const { state, content } = setup();
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const rerolled = good(choose(start, content, ["norman-sanity:0"], 6));
  const strength = good(choose(rerolled, content, [], 1));
  expect(strength.activeTest!.skill).toBe("strength");
  expect(strength.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  expect(strength.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
});
