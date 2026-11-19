import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("closes the Abyss Gate with a Sword and no Silver Key", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_23";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"];
  state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.skillImprovements.will).toBe(1);
  expect(result.state.activeGateIds).toEqual([]);
  expect(result.state.privateState.deckOrderById.gates).toContain("gate");
  expect(result.state.otherWorldDiscardIds).toContain(card);
});



it.each([[6, 1], [1, 6], [1, 1]] as const)("resolves both Abyss tests %i/%i after a physical Clue reroll", (firstDie, secondDie) => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_23";
  state.players[0]!.artifactIds = [sword]; state.players[0]!.clues = 1;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"]; state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => firstDie };
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!first.ok) throw new Error(first.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: first.state.pendingDecision!.id, selectedOptionIds: ["die-0"] };
  expect(executeCommand(first.state, "guest", command, content, ctx).ok).toBe(false);
  for (const field of ["seal", "gate", "queue", "sword", "clue", "tree"]) {
    const bad = structuredClone(first.state), rules = structuredClone(content);
    if (field === "seal") { delete bad.privateState.trishWorldEncounter; delete bad.pendingLocationEncounter!.swordWorldCheckpointRequired; }
    if (field === "gate") bad.activeGateIds = [];
    if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "sword") bad.players[0]!.artifactIds = [];
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "tree") rules.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
    const before = structuredClone(bad); let calls = 0;
    expect(executeCommand(bad, "host", command, rules, { ...ctx, rollDie: () => { calls++; return 1; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(calls).toBe(0);
  }
  let rolls = 0;
  const paid = executeCommand(JSON.parse(JSON.stringify(first.state)), "host", command, content, { ...ctx, rollDie: () => rolls++ === 0 ? firstDie : secondDie }); if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.clues).toBe(0); expect(paid.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  let current = paid.state;
  for (let i = 0; i < 3 && current.pendingDecision; i++) {
    const next = executeCommand(current, "host", { type: "RESOLVE_DECISION", decisionId: current.pendingDecision.id, selectedOptionIds: [] }, content, { ...ctx, rollDie: () => secondDie });
    if (!next.ok) throw new Error(next.error.code); current = next.state;
  }
  expect(current.players[0]!.conditionIds).toContain(firstDie === 6 ? "condition_back_injury_01" : "condition_leg_injury_01");
  expect(current.players[0]!.health).toBe(state.players[0]!.health - (firstDie === 1 && secondDie === 1 ? 1 : 0));
  expect(current.players[0]!.sanity).toBe(state.players[0]!.sanity - (firstDie === 1 && secondDie === 1 ? 1 : 0));
  expect(current.activeGateIds).toEqual(["gate"]); expect(current.otherWorldDiscardIds).toContain(card);
});


it.each(["norman", "peer-trish", "foreign-artifact", "duplicate", "tree", "clue"])("rejects unsupported %s before drawing Abyss", variant => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_23";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"]; state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "peer-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "foreign-artifact") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_grotesque_statue"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  if (variant === "clue") state.players[0]!.clues = 1;
  const before = structuredClone(state); let calls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { calls++; return 6; }, shuffle: <T>(items: T[]) => { calls++; return items; } }).ok).toBe(false);
  expect(state).toEqual(before); expect(calls).toBe(0);
});
