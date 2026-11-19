import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, trishWorldCheckpointValid } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("discards the non-Key Sword on the failed Dreamlands encounter", () => {
  const fixture = keyWorldFixture(); const state = fixture.state, content = structuredClone(fixture.content);
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code + ": " + start.error.message);
  expect(start.state.pendingDecision!.optionIds).toContain(sword);
  const done = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [sword] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.artifactIds).toEqual([]);
  expect(done.state.artifactDiscardIds).toContain(sword);
  expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toContain(card);
  expect(done.state.pendingLocationEncounter).toBeUndefined();
});

it.each(["duplicate", "tree", "foreign", "norman", "trish"])("rejects %s before drawing", kind => {
  const fixture = keyWorldFixture(); const state = fixture.state, content = structuredClone(fixture.content);
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  if (kind === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (kind === "tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  if (kind === "foreign") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_grotesque_statue"]; }
  if (kind === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (kind === "trish") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.investigatorId = "trish_scarborough"; }
  let rolls = 0; const before = structuredClone(state);
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each(["accept", "skip"])("resolves successful Dreamlands with %s", choice => {
  const fixture = keyWorldFixture(); const state = fixture.state, content = structuredClone(fixture.content);
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code + ": " + start.error.message);
  const done = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [choice] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0", "clue-1"]);
  expect(done.state.players[0]!.health).toBe(state.players[0]!.health - (choice === "accept" ? 1 : 0));
  expect(Boolean(done.state.players[0]!.delayed)).toBe(choice === "skip");
  expect(done.state.activeGateIds).toEqual(choice === "accept" ? [] : ["gate"]);
  if (choice === "accept") expect([...done.state.privateState.deckOrderById.gates!, ...done.state.discardedGateIds!]).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toContain(card);
});


it.each(["remove", "transfer", "queue", "gate", "seal"])("rejects changed %s during the Sword discard decision", kind => {
  const fixture = keyWorldFixture(); const state = fixture.state, content = structuredClone(fixture.content);
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const altered = structuredClone(start.state);
  if (kind === "remove" || kind === "transfer") altered.players[0]!.artifactIds = [];
  if (kind === "transfer") altered.players[1]!.artifactIds = [sword];
  if (kind === "queue") altered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  if (kind === "gate") altered.activeGateIds = [];
  if (kind === "seal") { delete altered.privateState.trishWorldEncounter; delete altered.pendingLocationEncounter!.swordWorldCheckpointRequired; }
  expect(trishWorldCheckpointValid(altered, content)).toBe(false);
  const before = structuredClone(altered); let randomCalls = 0;
  const result = executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: [sword] }, content, { ...ctx, rollDie: () => { randomCalls++; return 1; }, shuffle: <T>(items: T[]) => { randomCalls++; return items; } });
  expect(result.ok).toBe(false); expect(altered).toEqual(before); expect(randomCalls).toBe(0);
});

it("rolls back a failed Artifact recycle on terminal Sword discard", () => {
  const fixture = keyWorldFixture(); const state = fixture.state, content = structuredClone(fixture.content);
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword];
  state.artifactDiscardIds = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  state.privateState.deckOrderById.artifacts = []; delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const before = structuredClone(start.state), command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: [sword] };
  expect(executeCommand(start.state, "host", command, content, { ...ctx, shuffle: () => { throw new Error("shuffle failed"); } }).ok).toBe(false);
  expect(start.state).toEqual(before);
  const done = executeCommand(start.state, "host", command, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.privateState.deckOrderById.artifacts).toContain(sword);
  expect(done.state.artifactDiscardIds).toEqual([]); expect(done.state.pendingLocationEncounter).toBeUndefined();
});

it("spends a physical Clue on the original Lore test with Sword held", () => {
  const fixture = keyWorldFixture(); const state = fixture.state, content = structuredClone(fixture.content);
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword]; state.players[0]!.clues = 1;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain("die-0");
  const rerolled = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["die-0"] }, content, ctx);
  if (!rerolled.ok) throw new Error(rerolled.error.code);
  expect(rerolled.state.players[0]!.clues).toBe(0); expect(rerolled.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(rerolled.state.players[0]!.artifactIds).toEqual([sword]); expect(trishWorldCheckpointValid(rerolled.state, content)).toBe(true);
});
