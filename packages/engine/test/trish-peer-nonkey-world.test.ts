import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type GameState } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["self and peer", "two peers"])("rejects duplicate Trish investigators: %s", variant => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  if (variant === "self and peer") state.players[0]!.investigatorId = "trish_scarborough";
  else state.players.push({ ...structuredClone(state.players[1]!), id: "third" });
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(state).toEqual(before); expect(rolls).toBe(0);
});

it("requires peer Trish consent for a physical Clue reroll without the Key", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.clues = 1;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  let ids = 0, rolls = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => { rolls++; return 1; } };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const choose = (s: GameState, player: string, option: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option }, content, context);
  const before = rolls;
  const request = choose(initial.state, "host", ["trish-clue:0:1"]);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  expect(choose(request.state, "host", ["allow"])).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
  const allow = choose(JSON.parse(JSON.stringify(request.state)), "guest", ["allow"]);
  if (!allow.ok) throw new Error(allow.error.code);
  expect(rolls).toBe(before);
  expect(allow.state.players[0]!.clues).toBe(1);
  const snapshot = structuredClone(allow.state);
  let attempted = 0, rolledBack = false;
  const failed = executeCommand(allow.state, "host", { type: "RESOLVE_DECISION", decisionId: allow.state.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, content, { ...context, rollDie: () => { if (++attempted === 2) throw new Error("exhausted"); return 6; }, checkpoint: () => ({ commit: () => {}, rollback: () => { rolledBack = true; } }) });
  expect(failed).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
  expect(rolledBack).toBe(true); expect(allow.state).toEqual(snapshot);
  const result = choose(allow.state, "host", ["trish-clue:0:1"]);
  if (!result.ok) throw new Error(result.error.code);
  expect(result.events.filter(event => event.type === "TEST_DIE_REROLLED")).toHaveLength(2);
  expect(result.state.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
});

it.each(["allow", "decline"])("binds peer %s, Gate, Clues and checkpoint before payment", answer => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.clues = 1;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  let ids = 0, rolls = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => { rolls++; return 1; } };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!initial.ok) throw new Error(initial.error.code);
  const choose = (s: GameState, player: string, option: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option }, content, context);
  const request = choose(initial.state, "host", ["trish-clue:1:0"]);
  if (!request.ok) throw new Error(request.error.code);
  const beforeRolls = rolls;
  const response = choose(request.state, "guest", [answer]);
  if (!response.ok) throw new Error(response.error.code);
  const option = answer === "allow" ? "trish-clue:1:0" : "die-1";
  expect(response.state.pendingDecision!.optionIds).toEqual([option]);
  expect(response.state.players[0]!.clues).toBe(1);
  for (const mutate of [
    (s: GameState) => { s.activeGateIds = []; },
    (s: GameState) => { s.players[1]!.locationId = "rome"; },
    (s: GameState) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
    (s: GameState) => { delete s.privateState.trishWorldEncounter; },
  ]) {
    const changed = structuredClone(response.state); mutate(changed);
    const snapshot = structuredClone(changed);
    expect(choose(changed, "host", [option]).ok).toBe(false);
    expect(changed).toEqual(snapshot);
    expect(rolls).toBe(beforeRolls);
  }
  const done = choose(response.state, "host", [option]);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.events.filter(event => event.type === "TEST_DIE_REROLLED")).toHaveLength(answer === "allow" ? 2 : 1);
  expect(done.state.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  expect(executeCommand(done.state, "guest", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: [answer] }, content, context).ok).toBe(false);
});

it.each(["one die", "optional"])("requires a checkpoint when peer provenance is stripped at %s", variant => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.clues = 1;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  if (variant === "one die") { content.investigators = structuredClone(content.investigators); content.investigators[state.players[0]!.investigatorId!]!.skills.will = 1; }
  else { const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_14", ...deck.filter(id => id !== "encounter_other_world_14")]; }
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = structuredClone(initial.state);
  delete restored.pendingLocationEncounter!.trishWorldCheckpointRequired;
  delete restored.pendingLocationEncounter!.trishPeer;
  delete restored.privateState.trishWorldEncounter;
  restored.pendingDecision!.optionIds = restored.pendingDecision!.optionIds.filter(id => !id.startsWith("trish-clue:"));
  const snapshot = structuredClone(restored); let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: variant === "optional" ? ["skip"] : [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING" } });
  expect(restored).toEqual(snapshot); expect(rolls).toBe(0);
});
