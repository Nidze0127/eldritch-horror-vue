import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each(["artifact_the_silver_key", "artifact_sword_of_saint_jerome"])("finishes Dreamlands after discarding %s", (selected) => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_sword_of_saint_jerome", key = "artifact_the_silver_key", card = "encounter_other_world_21";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const decline = (s: typeof state) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const offer = decline(decline(first));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: offer.pendingDecision!.id, selectedOptionIds: [selected] };
  expect(executeCommand(offer, "guest", command, content, ctx).ok).toBe(false);
  for (const field of ["gate", "queue", "checkpoint", "content", "supply"]) {
    const altered = structuredClone(offer), rules = structuredClone(content);
    if (field === "gate") altered.activeGateIds = [];
    if (field === "queue") altered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
    if (field === "content") rules.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
    if (field === "supply") altered.privateState.deckOrderById.artifacts!.push(key);
    const before = structuredClone(altered);
    expect(executeCommand(altered, "host", command, rules, ctx).ok).toBe(false);
    expect(altered).toEqual(before);
  }
  const done = good(executeCommand(offer, "host", { type: "RESOLVE_DECISION", decisionId: offer.pendingDecision!.id, selectedOptionIds: [selected] }, content, ctx));
  expect(done.players[0]!.artifactIds).toEqual([selected === key ? statue : key]);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toContain(card);
  expect(done.pendingLocationEncounter).toBeUndefined();
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it("rolls back a failed Artifact recycle after the terminal Key discard", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_sword_of_saint_jerome", key = "artifact_the_silver_key", card = "encounter_other_world_21";
  state.players[0]!.artifactIds!.push(statue);
  state.artifactDiscardIds = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  state.privateState.deckOrderById.artifacts = [];
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const decline = (s: typeof state) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const offer = decline(decline(first)); const before = structuredClone(offer);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: offer.pendingDecision!.id, selectedOptionIds: [key] };
  expect(executeCommand(offer, "host", command, content, { ...ctx, shuffle: () => { throw new Error("shuffle failed"); } }).ok).toBe(false);
  expect(offer).toEqual(before);
  const done = good(executeCommand(offer, "host", command, content, ctx));
  expect(done.privateState.deckOrderById.artifacts).toContain(key);
  expect(done.artifactDiscardIds).toEqual([]);
  expect(done.pendingLocationEncounter).toBeUndefined();
});

it.each(["accept", "skip"])("resolves Sword Dreamlands Lore success with %s", choice => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const offer = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(JSON.parse(JSON.stringify(offer)), "host", { type: "RESOLVE_DECISION", decisionId: offer.pendingDecision!.id, selectedOptionIds: [choice] }, content, ctx));
  expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0", "clue-1"]);
  expect(done.players[0]!.health).toBe(state.players[0]!.health - (choice === "accept" ? 1 : 0));
  expect(Boolean(done.players[0]!.delayed)).toBe(choice === "skip");
  expect(done.activeGateIds).toEqual(choice === "accept" ? [] : ["gate"]);
});


it.each(["norman", "trish", "statue", "foreign", "duplicate", "tree"])("rejects unsupported %s before randomness", scenario => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  if (scenario === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (scenario === "trish") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.investigatorId = "trish_scarborough"; }
  if (scenario === "statue") { state.players[0]!.artifactIds!.push("artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (scenario === "foreign") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_grotesque_statue"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (scenario === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (scenario === "tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  let rolls = 0;
  const before = structuredClone(state);
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});

