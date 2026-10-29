import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each(["artifact_the_silver_key", "artifact_grotesque_statue"])("finishes Dreamlands after discarding %s", (selected) => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", key = "artifact_the_silver_key", card = "encounter_other_world_21";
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
  const statue = "artifact_grotesque_statue", key = "artifact_the_silver_key", card = "encounter_other_world_21";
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
