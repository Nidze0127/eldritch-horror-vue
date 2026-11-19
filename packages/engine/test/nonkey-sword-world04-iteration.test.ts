import { expect, it } from "vitest";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("offers the Lost Carcosa delay after closing the Gate with a non-Key Sword", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.activeGateIds).toEqual([]);
  expect(result.state.pendingDecision).toBeDefined();
});
import { executeCommand } from "../src/index.js";

it.each(["accept", "skip"])("resolves the closed-Gate choice: %s", option => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "a", locationId: "arkham" }, { id: "b", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["a", "b"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: [option] };
  for (const field of ["seal", "gate", "queue", "sword", "tree"]) {
    const bad = structuredClone(start.state), rules = structuredClone(content);
    if (field === "seal") { delete bad.privateState.trishWorldEncounter; delete bad.pendingLocationEncounter!.swordWorldCheckpointRequired; }
    if (field === "gate") bad.activeGateIds = ["gate"];
    if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "sword") bad.players[0]!.artifactIds = [];
    if (field === "tree") rules.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
    const before = structuredClone(bad); let calls = 0;
    expect(executeCommand(bad, "host", command, rules, { ...ctx, rollDie: () => { calls++; return 6; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(calls).toBe(0);
  }
  expect(executeCommand(start.state, "guest", command, content, ctx).ok).toBe(false);
  const done = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", command, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(Boolean(done.state.players[0]!.delayed)).toBe(option === "accept");
  expect(done.state.players[0]!.clues).toBe(option === "accept" ? 2 : 0);
  expect(done.state.privateState.tokenPoolById["held_clues:host"] ?? []).toHaveLength(option === "accept" ? 2 : 0);
  if (option === "accept") { expect(done.state.privateState.tokenPoolById["held_clues:host"]!.slice().sort()).toEqual(["a", "b"]); expect(done.state.privateState.tokenPoolById.clues).toEqual([]); }
  expect(done.state.privateState.deckOrderById.gates!.filter(id => id === "gate")).toHaveLength(1);
  expect(done.state.otherWorldDiscardIds!.filter(id => id === card)).toHaveLength(1);
});

it("advances Doom after both Lost Carcosa tests fail", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  state.players[0]!.artifactIds = [sword]; state.ancientOneId = "azathoth"; state.doom = 10;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const done = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.doom).toBe(9); expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toContain(card);
});

it.each(["norman", "trish", "other artifact", "duplicate sword", "altered tree", "invalid clue"])("rejects unsupported %s before Lost Carcosa draw", variant => {
  const fixture = keyWorldFixture(), state = fixture.state, content = structuredClone(fixture.content);
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  state.players[0]!.artifactIds = [sword]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "other artifact") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_grotesque_statue"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (variant === "duplicate sword") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "altered tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  if (variant === "invalid clue") state.players[0]!.clues = 1;
  const before = structuredClone(state); let calls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { calls++; return 6; }, shuffle: <T>(items: T[]) => { calls++; return items; } });
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(calls).toBe(0);
});
it("spends a physical Clue to reroll Lore and resumes the Gate choice", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  state.players[0]!.artifactIds = [sword]; state.players[0]!.clues = 1;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "held", locationId: "arkham" }]; state.privateState.tokenPoolById["held_clues:host"] = ["held"]; state.privateState.tokenPoolById.clues = [];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["die-0"] };
  const bad = structuredClone(start.state); bad.privateState.tokenPoolById["held_clues:host"] = [];
  const before = structuredClone(bad); let rolls = 0;
  expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(bad).toEqual(before); expect(rolls).toBe(0);
  const result = executeCommand(start.state, "host", command, content, ctx); if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.clues).toBe(0); expect(result.state.privateState.tokenPoolById.clue_discard).toContain("held");
  expect(result.state.activeGateIds).toEqual([]); expect(result.state.pendingDecision).toBeDefined();
});

it("keeps Doom unchanged when Influence succeeds after Lore fails", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  state.players[0]!.artifactIds = [sword]; state.ancientOneId = "azathoth"; state.doom = 10;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  let rolls = 0; const firstPool = Math.max(1, content.investigators.mark_harrigan!.skills.lore - 1);
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => rolls++ < firstPool ? 1 : 6 }); if (!result.ok) throw new Error(result.error.code);
  expect(result.state.doom).toBe(10); expect(result.state.activeGateIds).toEqual(["gate"]); expect(result.state.otherWorldDiscardIds).toContain(card);
});
