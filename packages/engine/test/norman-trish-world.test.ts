import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets peer Trish authorize Norman's Sanity substitution for two dice", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!start.ok) throw new Error(JSON.stringify(start.error));

  expect(start.state.pendingDecision!.optionIds).toContain("trish-norman:0:1");
  const choose = (s: typeof state, player: string, option: string) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, content, context);
  const requested = choose(start.state, "host", "trish-norman:0:1");
  if (!requested.ok) throw new Error(requested.error.code);
  expect(requested.state.pendingDecision!.playerId).toBe("guest");
  const allowed = choose(JSON.parse(JSON.stringify(requested.state)), "guest", "allow");
  if (!allowed.ok) throw new Error(allowed.error.code);
  const result = choose(allowed.state, "host", "trish-norman:0:1");
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(result.events.filter(e => e.type === "TEST_DIE_REROLLED")).toHaveLength(2);
});




it("declining peer consent retains Norman's original die and charges only after confirmation", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0, rolls = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => { rolls++; return 1; } };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const choose = (s: typeof state, actor: string, option: string, ctx = context) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx);
  const request = choose(initial.state, "host", "trish-norman:1:0");
  if (!request.ok) throw new Error(request.error.code);
  const before = rolls;
  expect(choose(request.state, "host", "decline").ok).toBe(false);
  const declined = choose(JSON.parse(JSON.stringify(request.state)), "guest", "decline");
  if (!declined.ok) throw new Error(declined.error.code);
  expect(declined.state.pendingDecision!.optionIds).toEqual(["norman-sanity:1"]);
  expect(declined.state.players[0]!.sanity).toBe(state.players[0]!.sanity);
  const done = choose(declined.state, "host", "norman-sanity:1");
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(rolls).toBe(before + 1);
  expect(done.state.pendingDecision!.optionIds).not.toContain("trish-norman:1:0");
  expect(done.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(choose(done.state, "guest", "decline").ok).toBe(false);
});

it("rejects changed Gate or Clue and rolls back a failed second die after consent", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0, rolls = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => { rolls++; return 1; } };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const choose = (s: typeof state, actor: string, option: string, ctx = context) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx);
  const request = choose(initial.state, "host", "trish-norman:0:1"); if (!request.ok) throw new Error(request.error.code);
  const allowed = choose(request.state, "guest", "allow"); if (!allowed.ok) throw new Error(allowed.error.code);
  for (const mutate of [(s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.privateState.tokenPoolById.clues = ["bogus"]; }, (s: typeof state) => { s.players[0]!.sanity--; }]) {
    const changed = structuredClone(allowed.state); mutate(changed); const before = structuredClone(changed), count = rolls;
    expect(choose(changed, "host", "trish-norman:0:1").ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(count);
  }
  const before = structuredClone(allowed.state); let count = 0, rollback = false;
  const failed = choose(allowed.state, "host", "trish-norman:0:1", { ...context, rollDie: () => { if (++count === 2) throw new Error("no die"); return 6; }, checkpoint: () => ({ commit: () => {}, rollback: () => { rollback = true; } }) });
  expect(failed).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } }); expect(rollback).toBe(true); expect(allowed.state).toEqual(before);
});
