import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each(["artifact_the_silver_key", "artifact_sword_of_saint_jerome", "artifact_grotesque_statue"] )("finishes Dreamlands with Statue after discarding %s", (selected) => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_sword_of_saint_jerome", key = "artifact_the_silver_key", card = "encounter_other_world_21";
  state.players[0]!.artifactIds!.push(statue, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_grotesque_statue");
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
  expect(done.players[0]!.artifactIds).toEqual([key, statue, "artifact_grotesque_statue"].filter(id => id !== selected));
  expect([...done.privateState.deckOrderById.artifacts!, ...done.artifactDiscardIds!].filter(id => id === selected)).toHaveLength(1);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toContain(card);
  expect(done.pendingLocationEncounter).toBeUndefined();
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it.each(["accept", "skip"])("resolves Sword and Statue Dreamlands Lore success with %s", choice => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds!.push(statue, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_grotesque_statue");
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
