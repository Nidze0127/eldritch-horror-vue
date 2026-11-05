import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Norman without the Key spend Sanity to reroll in Future", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  let ids = 0, die = 1;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => die };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain("norman-sanity:0");
  die = 6;
  const result = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, context);
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(result.events.filter(e => e.type === "TEST_DIE_REROLLED")).toHaveLength(1);
  expect(result.state.pendingLocationEncounter).toBeUndefined();
  expect(result.state.activeGateIds).not.toContain("gate");
});

it("rejects altered restored Norman continuations without mutation or randomness", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  let rolls = 0;
  const context = { ...spellContext, rollDie: () => { rolls++; return 1; } };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!start.ok) throw new Error(start.error.code);
  for (const mutate of [
    (s: typeof state) => { delete s.privateState.trishWorldEncounter; delete s.pendingLocationEncounter!.trishWorldCheckpointRequired; },
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { s.players[0]!.sanity--; },
    (s: typeof state) => { s.privateState.tokenPoolById.clues = ["fake"]; },
  ]) {
    const changed = JSON.parse(JSON.stringify(start.state)) as typeof state;
    mutate(changed);
    const before = structuredClone(changed), count = rolls;
    const result = executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, context);
    expect(result.ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(count);
  }
});

it("keeps unsupported Norman cards and peer Trish closed before drawing", () => {
  for (const variant of ["card", "peer"]) {
    const { state, content } = keyWorldFixture();
    state.players[0]!.investigatorId = "norman_withers";
    content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
    state.players[0]!.artifactIds = [];
    state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
    if (variant === "card") state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_13", ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== "encounter_other_world_13")];
    else { state.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_14", ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== "encounter_other_world_14")]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
    const before = structuredClone(state); let rolls = 0;
    expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } })).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
    expect(state).toEqual(before); expect(rolls).toBe(0);
  }
});

it("spends at most once per round and rolls back failed randomness", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[0]!.clues = 1; content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  let ids = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context); if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] };
  const snapshot = structuredClone(start.state); let rollback = false;
  const failed = executeCommand(start.state, "host", command, content, { ...context, rollDie: () => { throw new Error("no dice"); }, checkpoint: () => ({ commit: () => {}, rollback: () => { rollback = true; } }) });
  expect(failed.ok).toBe(false); expect(rollback).toBe(true); expect(start.state).toEqual(snapshot);
  const result = executeCommand(start.state, "host", command, content, context); if (!result.ok) throw new Error(result.error.code);
  expect(result.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  expect(result.state.pendingDecision!.optionIds).toContain("die-0");
  expect(result.state.players[0]!.clues).toBe(1);
});

it("does not offer Norman's substitution at one Sanity", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[0]!.sanity = 1;
  state.players[0]!.clues = 1; content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain("die-0");
  expect(start.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
});

it("preserves Gate Box closure and physical Clue with Norman's restored reroll", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: content.investigators.mark_harrigan! };
  state.players[0]!.artifactIds = ["artifact_gate_box"];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_gate_box");
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0"];
  let die = 1, ids = 0;
  const context = { ...spellContext, createId: () => `id-${++ids}`, rollDie: () => die };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context); if (!start.ok) throw new Error(start.error.code);
  die = 6;
  const result = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, context);
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.activeGateIds).not.toContain("gate");
  expect(result.state.players[0]!.clues).toBe(1);
  expect(result.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
});
