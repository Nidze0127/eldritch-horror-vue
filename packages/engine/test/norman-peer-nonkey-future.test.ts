import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets peer Trish authorize Norman's Sanity reroll without the Key in Future", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0, die = 1;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => die };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain("trish-norman:0:1");
  const choose = (s: typeof state, actor: string, option: string) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, content, context);
  const requested = choose(start.state, "host", "trish-norman:0:1");
  if (!requested.ok) throw new Error(requested.error.code);
  expect(requested.state.pendingDecision!.playerId).toBe("guest");
  const allowed = choose(JSON.parse(JSON.stringify(requested.state)), "guest", "allow");
  if (!allowed.ok) throw new Error(allowed.error.code);
  const before = structuredClone(allowed.state); let attempts = 0, rolledBack = false;
  const failed = executeCommand(allowed.state, "host", { type: "RESOLVE_DECISION", decisionId: allowed.state.pendingDecision!.id, selectedOptionIds: ["trish-norman:0:1"] }, content, {
    ...context, rollDie: () => { if (++attempts === 2) throw new Error("die unavailable"); return 6; },
    checkpoint: () => ({ commit: () => {}, rollback: () => { rolledBack = true; } }),
  });
  expect(failed).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
  expect(rolledBack).toBe(true); expect(allowed.state).toEqual(before);
  die = 6;
  const result = choose(allowed.state, "host", "trish-norman:0:1");
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(result.events.filter(e => e.type === "TEST_DIE_REROLLED")).toHaveLength(2);
});

it("spends one physical Clue after peer approval without spending Norman's Sanity", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[0]!.clues = 1; content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0, die = 1;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => die };
  const choose = (s: typeof state, actor: string, option: string) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, content, context);
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context); if (!start.ok) throw new Error(start.error.code);
  const request = choose(start.state, "host", "trish-clue:0:1"); if (!request.ok) throw new Error(request.error.code);
  const allowed = choose(JSON.parse(JSON.stringify(request.state)), "guest", "allow"); if (!allowed.ok) throw new Error(allowed.error.code);
  die = 6;
  const done = choose(allowed.state, "host", "trish-clue:0:1"); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.clues).toBe(0); expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(done.events.filter(e => e.type === "TEST_DIE_REROLLED")).toHaveLength(2);
});

it("protects consent and payment through restoration and decline", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0, rolls = 0, die = 1;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => { rolls++; return die; } };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context); if (!start.ok) throw new Error(start.error.code);
  const choose = (s: typeof state, actor: string, option: string, ctx = context) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx);
  const request = choose(start.state, "host", "trish-norman:0:1"); if (!request.ok) throw new Error(request.error.code);
  expect(choose(request.state, "host", "allow").ok).toBe(false);
  for (const mutate of [
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { s.players[0]!.sanity--; },
    (s: typeof state) => { s.players[1]!.locationId = "rome"; },
    (s: typeof state) => { s.privateState.tokenPoolById.clues = ["fake"]; },
    (s: typeof state) => { delete s.privateState.trishWorldEncounter; delete s.pendingLocationEncounter!.trishWorldCheckpointRequired; },
  ]) {
    const changed = JSON.parse(JSON.stringify(request.state)) as typeof state; mutate(changed);
    const before = structuredClone(changed), count = rolls;
    expect(choose(changed, "guest", "allow").ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(count);
  }
  const declined = choose(JSON.parse(JSON.stringify(request.state)), "guest", "decline"); if (!declined.ok) throw new Error(declined.error.code);
  expect(declined.state.pendingDecision!.optionIds).toEqual(["norman-sanity:0"]);
  expect(declined.state.players[0]!.sanity).toBe(state.players[0]!.sanity);
  die = 6;
  const done = choose(declined.state, "host", "norman-sanity:0"); if (!done.ok) throw new Error(done.error.code);
  expect(done.events.filter(e => e.type === "TEST_DIE_REROLLED")).toHaveLength(1); expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.state.activeGateIds).not.toContain("gate"); expect(done.state.otherWorldDiscardIds).toContain("encounter_other_world_02");
  expect(executeCommand(done.state, "guest", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["decline"] }, content, context).ok).toBe(false);
});
