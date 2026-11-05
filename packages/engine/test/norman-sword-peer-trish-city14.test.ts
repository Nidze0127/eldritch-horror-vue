import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("combines Norman, peer Trish and Sword in City 14", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_14", sword = "artifact_sword_of_saint_jerome";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => 1 };
  const choose = (s: typeof state, actor: string, option: string) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, content, context);
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!start.ok) throw new Error(start.error.code);
  const test = choose(start.state, "host", "skip");
  if (!test.ok) throw new Error(test.error.code);
  expect(test.state.activeTest!.dicePool).toBe(content.investigators.norman_withers!.skills.strength);
  const request = choose(test.state, "host", "trish-norman:0:1");
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  const allowed = choose(JSON.parse(JSON.stringify(request.state)), "guest", "allow");
  if (!allowed.ok) throw new Error(allowed.error.code);
  const rolled = choose(allowed.state, "host", "trish-norman:0:1");
  if (!rolled.ok) throw new Error(rolled.error.code);
  expect(rolled.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(rolled.events.filter(event => event.type === "TEST_DIE_REROLLED")).toHaveLength(2);
});
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { holdSpell } from "./spell-fixtures.js";

function setup() {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_14", sword = "artifact_sword_of_saint_jerome";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0, die = 1;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => die };
  const choose = (s: typeof state, actor: string, options: string[]) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, context);
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  return { state, content, context, choose, good, success: () => { die = 6; }, card, sword };
}

it.each(["allow", "decline"])("finishes with canonical Norman after Trish %s", answer => {
  const f = setup();
  const cost = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.context));
  const test = f.good(f.choose(cost, "host", ["accept-silver-key"]));
  expect(test.activeTest!.dicePool).toBe(f.content.investigators.norman_withers!.skills.will);
  const consent = f.good(f.choose(test, "host", ["trish-norman:0:1"]));
  expect(f.choose(consent, "host", ["allow"])).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
  const approved = f.good(f.choose(JSON.parse(JSON.stringify(consent)), "guest", [answer]));
  const option = answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0";
  expect(approved.pendingDecision!.optionIds).toEqual([option]);
  f.success();
  const rerolled = f.choose(approved, "host", [option]);
  if (!rerolled.ok) throw new Error(rerolled.error.code);
  expect(rerolled.events.filter(e => e.type === "TEST_DIE_REROLLED")).toHaveLength(answer === "allow" ? 2 : 1);
  expect(rerolled.state.players[0]!.sanity).toBe(f.state.players[0]!.sanity - 1);
  const done = f.good(f.choose(rerolled.state, "host", []));
  expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([f.card]);
  expect([...done.privateState.deckOrderById.gates!, ...done.discardedGateIds!].filter(id => id === "gate")).toHaveLength(1);
  expect(done.privateState.spells!.heldByPlayer.host).toContain("spell_feed_the_mind_01");
  const beforeReplay = structuredClone(done);
  const replay = executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: approved.pendingDecision!.id, selectedOptionIds: [option] }, f.content, f.context);
  expect(replay.ok).toBe(false); expect(done).toEqual(beforeReplay);
});

it.each(["gate", "clue", "sword", "checkpoint", "peer", "sanity"])("rejects %s tampering after consent", field => {
  const f = setup();
  const cost = f.good(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.context));
  const test = f.good(f.choose(cost, "host", ["skip"]));
  const consent = f.good(f.choose(test, "host", ["trish-norman:0:1"]));
  const approved = f.good(f.choose(consent, "guest", ["allow"]));
  const changed = structuredClone(approved);
  if (field === "gate") changed.activeGateIds = [];
  if (field === "clue") changed.players[0]!.clues++;
  if (field === "sword") changed.players[0]!.artifactIds = changed.players[0]!.artifactIds!.filter(id => id !== f.sword);
  if (field === "checkpoint") delete changed.privateState.silverKeyEncounter;
  if (field === "peer") changed.players[1]!.locationId = "rome";
  if (field === "sanity") changed.players[0]!.sanity--;
  const before = structuredClone(changed); expect(f.choose(changed, "host", ["trish-norman:0:1"]).ok).toBe(false); expect(changed).toEqual(before);
});

it("keeps Norman, peer Trish and Statue guarded", () => {
  const f = setup(), statue = "artifact_grotesque_statue";
  f.state.players[0]!.artifactIds!.push(statue);
  f.state.privateState.deckOrderById.artifacts = f.state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const before = structuredClone(f.state);
  expect(resolveOtherWorldEncounter(f.state, "host", "gate", f.content, f.context).ok).toBe(false); expect(f.state).toEqual(before);
});
