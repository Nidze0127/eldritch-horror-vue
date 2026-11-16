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

it("requests peer Trish consent for Norman Sanity on Dreamlands 07", () => {
  const { state, content } = setup();
  state.players[1]!.investigatorId = "trish_scarborough";
  content.investigators.trish_scarborough = baseGameInvestigators.find(i => i.id === "trish_scarborough")!;
  state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.skillImprovements.will = 2;
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const request = good(choose(start, content, ["trish-norman:0:1"]));
  expect(request.pendingDecision!.playerId).toBe("guest");
  expect(request.players[0]!.sanity).toBe(state.players[0]!.sanity);
});


it.each(["allow", "decline"])("handles peer %s and spends the physical Clue after confirmation", answer => {
  const { state, content, card } = setup();
  state.players[0]!.skillImprovements.will = 2;
  state.players[1]!.investigatorId = "trish_scarborough";
  content.investigators.trish_scarborough = baseGameInvestigators.find(i => i.id === "trish_scarborough")!;
  state.players[1]!.locationId = state.players[0]!.locationId;
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const select = (s: typeof state, actor: string, options: string[], ctx = fail) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const consent = good(select(start, "host", ["trish-clue:0:1"]));
  expect(consent.players[0]!.clues).toBe(1);
  expect(select(consent, "host", ["allow"]).ok).toBe(false);
  for (const field of ["checkpoint", "gate", "queue", "clue", "peer"]) {
    const changed = structuredClone(consent);
    if (field === "checkpoint") delete changed.privateState.trishWorldEncounter;
    if (field === "gate") changed.activeGateIds = [];
    if (field === "queue") changed.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "clue") changed.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "peer") changed.players[1]!.locationId = "rome";
    const before = structuredClone(changed); let rolls = 0;
    expect(select(changed, "guest", ["allow"], { ...fail, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(changed).toEqual(before); expect(rolls).toBe(0);
  }
  const approved = good(select(JSON.parse(JSON.stringify(consent)), "guest", [answer]));
  const rolled = good(select(approved, "host", [answer === "allow" ? "trish-clue:0:1" : "die-0"], success));
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
  expect(rolled.activeTest!.dicePool).toBe(start.activeTest!.dicePool);
  expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  const strength = good(select(rolled, "host", [], success));
  const done = good(select(strength, "host", [], success));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each(["allow", "decline"])("uses Norman Sanity once after peer %s", answer => {
  const { state, content, card } = setup(); state.players[0]!.skillImprovements.will = 2;
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  content.investigators.trish_scarborough = baseGameInvestigators.find(i => i.id === "trish_scarborough")!;
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const select = (s: typeof state, actor: string, options: string[], ctx = fail) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const consent = good(select(start, "host", ["trish-norman:0:1"]));
  expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity);
  const approved = good(select(JSON.parse(JSON.stringify(consent)), "guest", [answer]));
  expect(approved.players[0]!.sanity).toBe(state.players[0]!.sanity);
  const changed = structuredClone(approved); delete changed.privateState.trishWorldEncounter; let rolls = 0;
  expect(select(changed, "host", [answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0"], { ...fail, rollDie: () => { rolls++; return 6; } }).ok).toBe(false); expect(rolls).toBe(0);
  const rolled = good(select(approved, "host", [answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0"], success));
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
  expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(rolled.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
  const strength = good(select(rolled, "host", [], success));
  expect(strength.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const done = good(select(strength, "host", [], success));
  expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it("rejects additional colocated Artifacts for this unverified combination before drawing", () => {
  const { state, content } = setup();
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[1]!.artifactIds = ["artifact_glass_of_mortlan"];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_glass_of_mortlan");
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } }); expect(rolls).toBe(0);
});
it.each([[1, 1], [6, 1]] as const)("preserves failure outcomes with peer Trish (Will %i, Strength %i)", (will, strength) => {
  const { state, content, card } = setup(); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => will }));
  const next = good(choose(start, content, [], strength)); const done = next.pendingDecision ? good(choose(next, content, [], strength)) : next;
  expect(done.players[0]!.delayed).toBe(true); expect(done.players[0]!.health).toBe(state.players[0]!.health - (will === 6 ? 2 : 0));
  expect((done.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(will === 1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
