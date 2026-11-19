import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("closes the Future Gate and gains physical Clues with a non-Key Sword", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.activeGateIds).toEqual([]);
  expect(result.state.privateState.deckOrderById.gates).toContain("gate");
  expect(result.state.otherWorldDiscardIds).toContain("encounter_other_world_02");
  expect(result.state.players[0]!.clues).toBe(2);
  expect(result.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
});

it.each([[6, 1], [1, 6], [1, 1]] as const)("resolves Future branch rolls %i/%i", (first, second) => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds = [sword]; state.players[0]!.sanity = 7;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => rolls++ < 3 ? first : second });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.activeGateIds).toEqual(first === 6 ? [] : ["gate"]);
  expect(result.state.players[0]!.sanity).toBe(first === 1 && second === 1 ? 1 : 7);
  expect(result.state.otherWorldDiscardIds).toContain("encounter_other_world_02");
});

it("rejects corruption after Gate closure and restores a physical Clue reroll", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds = [sword]; state.players[0]!.clues = 1;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  content.clues = [{ id: "held", locationId: "arkham" }, { id: "reward-1", locationId: "arkham" }, { id: "reward-2", locationId: "arkham" }];
  state.privateState.tokenPoolById["held_clues:host"] = ["held"]; state.privateState.tokenPoolById.clues = ["reward-1", "reward-2"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!initial.ok) throw new Error(initial.error.code);
  const advanced = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: initial.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!advanced.ok) throw new Error(advanced.error.code);
  expect(advanced.state.activeGateIds).toEqual([]); expect(advanced.state.activeTest!.skill).toBe("observation");
  const command = { type: "RESOLVE_DECISION" as const, decisionId: advanced.state.pendingDecision!.id, selectedOptionIds: ["die-0"] };
  for (const field of ["seal", "gate", "queue", "sword", "clue", "tree"]) {
    const bad = structuredClone(advanced.state), rules = structuredClone(content);
    if (field === "seal") { delete bad.privateState.trishWorldEncounter; delete bad.pendingLocationEncounter!.swordWorldCheckpointRequired; }
    if (field === "gate") bad.activeGateIds = ["gate"];
    if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "sword") bad.players[0]!.artifactIds = [];
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "tree") rules.otherWorldEncounters!.find(c => c.id === "encounter_other_world_02")!.sections.initial = { kind: "effects", effects: [] };
    const before = structuredClone(bad); let calls = 0;
    expect(executeCommand(bad, "host", command, rules, { ...ctx, rollDie: () => { calls++; return 6; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(calls).toBe(0);
  }
  expect(executeCommand(advanced.state, "guest", command, content, ctx).ok).toBe(false);
  const done = executeCommand(JSON.parse(JSON.stringify(advanced.state)), "host", command, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.clues).toBe(2); expect(done.state.privateState.tokenPoolById.clue_discard).toContain("held");
  expect(done.state.privateState.tokenPoolById["held_clues:host"]).toEqual(expect.arrayContaining(["reward-1", "reward-2"]));
  expect(done.state.privateState.deckOrderById.gates!.filter(id => id === "gate")).toHaveLength(1);
  expect(done.state.otherWorldDiscardIds!.filter(id => id === "encounter_other_world_02")).toHaveLength(1);
});



it.each(["norman", "trish", "other artifact", "duplicate sword", "altered tree", "invalid clue"])("rejects unsupported %s before Future draw", variant => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds = [sword]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "other artifact") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_grotesque_statue"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (variant === "duplicate sword") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "altered tree") content.otherWorldEncounters!.find(c => c.id === "encounter_other_world_02")!.sections.initial = { kind: "effects", effects: [] };
  if (variant === "invalid clue") state.players[0]!.clues = 1;
  const before = structuredClone(state); let calls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { calls++; return 6; }, shuffle: <T>(items: T[]) => { calls++; return items; } });
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(calls).toBe(0);
});
