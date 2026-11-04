import { expect, it } from "vitest";
import { createDeterministicEngineContext, executeCommand, resolveOtherWorldEncounter, type GameState } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("requires peer Trish consent before the Key owner can reroll two dice", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0, rolls = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => { rolls++; return 1; } };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const choose = (s: GameState, player: string, option: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option }, content, context);
  const initialRolls = rolls;
  const requested = choose(initial.state, "host", ["trish-key:0:1"]);
  if (!requested.ok) throw new Error(requested.error.code);
  expect(rolls).toBe(initialRolls);
  expect(requested.state.pendingDecision?.playerId).toBe("guest");
  expect(choose(requested.state, "host", ["allow"])).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
  const allowed = choose(JSON.parse(JSON.stringify(requested.state)), "guest", ["allow"]);
  if (!allowed.ok) throw new Error(allowed.error.code);
  expect(rolls).toBe(initialRolls);
  expect(allowed.state.pendingDecision?.playerId).toBe("host");
  const completed = choose(allowed.state, "host", ["trish-key:0:1"]);
  if (!completed.ok) throw new Error(completed.error.code);
  expect(rolls).toBe(initialRolls + 2);
});

it("keeps the one-die discount available when peer Trish declines", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0, rolls = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => { rolls++; return 1; } };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const choose = (s: GameState, player: string, option: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option }, content, context);
  const initialRolls = rolls;
  const requested = choose(initial.state, "host", ["trish-key:0:1"]);
  if (!requested.ok) throw new Error(requested.error.code);
  const declined = choose(requested.state, "guest", ["decline"]);
  if (!declined.ok) throw new Error(declined.error.code);
  expect(rolls).toBe(initialRolls);
  expect(declined.state.pendingDecision?.optionIds).toEqual(["silver-key-discount:0"]);
  expect(declined.state.pendingDecision?.minSelections).toBe(1);
  const single = choose(declined.state, "host", ["silver-key-discount:0"]);
  if (!single.ok) throw new Error(single.error.code);
  expect(rolls).toBe(initialRolls + 1);
});

it("rejects changed Gate, peer and Clue inventory after consent before payment or dice", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0, rolls = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => { rolls++; return 1; } };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const choose = (s: GameState, player: string, option: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option }, content, context);
  const request = choose(initial.state, "host", ["trish-key:0:1"]);
  if (!request.ok) throw new Error(request.error.code);
  const allow = choose(request.state, "guest", ["allow"]);
  if (!allow.ok) throw new Error(allow.error.code);
  const initialRolls = rolls;
  for (const mutate of [(s: GameState) => { s.activeGateIds = []; }, (s: GameState) => { s.players[1]!.investigatorId = "mark_harrigan"; }, (s: GameState) => { s.privateState.tokenPoolById.clues = ["bogus"]; }]) {
    const changed = JSON.parse(JSON.stringify(allow.state)) as GameState;
    mutate(changed);
    const before = structuredClone(changed);
    expect(choose(changed, "host", ["trish-key:0:1"]).ok).toBe(false);
    expect(changed).toEqual(before);
    expect(rolls).toBe(initialRolls);
  }
});

it("spends the physical Clue once only after consent and rolls back a failed second die", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  let ids = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => 1 };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const choose = (s: GameState, player: string, option: string[], ctx = context) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option }, content, ctx);
  const request = choose(initial.state, "host", ["trish-clue:0:1"]);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.players[0]!.clues).toBe(1);
  const allowed = choose(request.state, "guest", ["allow"]);
  if (!allowed.ok) throw new Error(allowed.error.code);
  expect(allowed.state.players[0]!.clues).toBe(1);
  const before = structuredClone(allowed.state);
  let rolls = 0, rollback = false;
  const failed = choose(allowed.state, "host", ["trish-clue:0:1"], { ...context, rollDie: () => { if (++rolls === 2) throw new Error("no die"); return 6; }, checkpoint: () => ({ commit: () => {}, rollback: () => { rollback = true; } }) });
  expect(failed).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
  expect(rollback).toBe(true);
  expect(allowed.state).toEqual(before);
  const limited = createDeterministicEngineContext({ dice: [6], ids: ["new-id"] });
  const exhausted = choose(allowed.state, "host", ["trish-clue:0:1"], limited);
  expect(exhausted).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
  expect(limited.rollDie()).toBe(6);
  const done = choose(allowed.state, "host", ["trish-clue:0:1"]);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.clues).toBe(0);
  expect(done.state.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  const replay = executeCommand(done.state, "guest", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, context);
  expect(replay.ok).toBe(false);
});

it("lets the owner choose either die as the original reroll before peer consent", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  let ids = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => 1 };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  expect(initial.state.pendingDecision!.optionIds).toContain("trish-key:1:0");
  const request = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: initial.state.pendingDecision!.id, selectedOptionIds: ["trish-key:1:0"] }, content, context);
  if (!request.ok) throw new Error(request.error.code);
  const decline = executeCommand(request.state, "guest", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["decline"] }, content, context);
  if (!decline.ok) throw new Error(decline.error.code);
  expect(decline.state.pendingDecision!.optionIds).toEqual(["silver-key-discount:1"]);
});
