import { baseGameInvestigators } from "../../content/src/investigators.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("closes the Abyss Gate with Trish, Silver Key and Sword", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_23";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"];
  state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!first.ok) throw new Error(first.error.code);
  const second = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!second.ok) throw new Error(second.error.code);
  expect(second.state.players[0]!.skillImprovements.will).toBe(1);
  const done = executeCommand(second.state, "host", { type: "RESOLVE_DECISION", decisionId: second.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each([[6, 1], [1, 6], [1, 1]] as const)("resolves Abyss branches %i/%i with Trish and a Sword", (initial, follow) => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_23";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"];
  state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => initial }));
  const next = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => follow }));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: next.pendingDecision!.id, selectedOptionIds: [] };
  expect(executeCommand(next, "guest", command, content, spellContext).ok).toBe(false);
  for (const field of ["gate", "queue", "checkpoint", "sword", "injury"]) {
    const bad = structuredClone(next);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
    if (field === "sword") bad.players[0]!.artifactIds = ["artifact_the_silver_key"];
    if (field === "injury") bad.privateState.tokenPoolById["condition:back_injury"] = ["condition_leg_injury_01"];
    const before = structuredClone(bad);
    expect(executeCommand(bad, "host", command, content, spellContext).ok).toBe(false);
    expect(bad).toEqual(before);
  }
  const done = good(executeCommand(structuredClone(next), "host", command, content, spellContext));
  expect(done.players[0]!.conditionIds).toEqual(initial === 6 ? ["condition_back_injury_01"] : ["condition_leg_injury_01"]);
  expect(done.players[0]!.health).toBe(state.players[0]!.health - (initial === 1 && follow === 1 ? 1 : 0));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (initial === 1 && follow === 1 ? 1 : 0));
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, spellContext).ok).toBe(false);
});

it.each(["die-0", "silver-key-discount:0", "silver-key-reroll:0"])("handles %s without losing physical Clue provenance", payment => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_23";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"];
  state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: [payment] };
  const bad = structuredClone(start.state); bad.privateState.tokenPoolById["held_clues:host"] = [];
  const before = structuredClone(bad); expect(executeCommand(bad, "host", command, content, ctx).ok).toBe(false); expect(bad).toEqual(before);
  const paid = executeCommand(start.state, "host", command, content, ctx);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.clues).toBe(payment === "die-0" ? 0 : 1);
  expect(paid.state.privateState.tokenPoolById["held_clues:host"]).toEqual(payment === "die-0" ? [] : ["clue-0"]);
  expect(paid.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(payment === "die-0" ? ["clue-0"] : []);
  let current = paid.state;
  for (let i = 0; i < 3 && current.pendingDecision; i++) { const next = executeCommand(current, "host", { type: "RESOLVE_DECISION", decisionId: current.pendingDecision.id, selectedOptionIds: [] }, content, ctx); if (!next.ok) throw new Error(next.error.code); current = next.state; }
  expect(current.pendingLocationEncounter).toBeUndefined(); expect(current.activeGateIds).toEqual(["gate"]); expect(current.otherWorldDiscardIds).toEqual([card]);
});

it.each(["trish", "statue", "foreign", "duplicate", "tree"])("rejects unsupported %s before drawing", variant => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_23";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"]; state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  if (variant === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "statue") { state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
  if (variant === "foreign") { const holder = state.players[1]!; holder.locationId = state.players[0]!.locationId; holder.artifactIds = [...(holder.artifactIds ?? []), statue]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  let rolls = 0; const before = structuredClone(state);
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toBe(variant === "duplicate" ? "ENCOUNTER_CONTENT_MISSING" : "ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0); expect(state).toEqual(before);
});
