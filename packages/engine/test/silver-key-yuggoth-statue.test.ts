import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("prevents Yuggoth's three Sanity loss with the Key and Statue", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, actor: string, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const second = good(run(first, "host", []));
  const reaction = good(run(second, "host", []));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  expect(run(reaction, "guest", [`${statue}:silver-key`]).ok).toBe(false);
  const corrupt = structuredClone(reaction); corrupt.activeGateIds = [];
  expect(run(corrupt, "host", [`${statue}:silver-key`]).ok).toBe(false);
  const paid = good(run(reaction, "host", [`${statue}:silver-key`]));
  expect(paid.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(paid.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(paid.privateState.usedStatueIds).toContain(statue);
  expect(paid.activeGateIds).toEqual(["gate"]);
  expect(paid.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(paid, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, ctx).ok).toBe(false);
});

it("closes the original Gate after Yuggoth's failed Will and successful Lore", () => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!first.ok) throw new Error(first.error.code);
  const second = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 6 }); if (!second.ok) throw new Error(second.error.code);
  const done = executeCommand(second.state, "host", { type: "RESOLVE_DECISION", decisionId: second.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
  expect(done.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
});

it("rejects a modified Yuggoth tree before drawing or rolling", () => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { ...c.sections, initial: { kind: "effects", effects: [] } } } : c);
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each([[6, 6, "close"], [6, 1, "delay"], [1, 1, "decline"]] as const)("resolves Yuggoth dice %i then %i as %s", (firstDie, secondDie, outcome) => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die: number) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => firstDie }));
  const second = good(run(first, [], secondDie));
  let done = good(run(second, [], 1));
  if (outcome === "decline") { done = good(run(done, ["skip"], 1)); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity! - 3); expect(done.privateState.usedStatueIds ?? []).not.toContain(statue); }
  if (outcome === "close") expect(done.activeGateIds).toEqual([]);
  else expect(done.activeGateIds).toEqual(["gate"]);
  if (outcome === "delay") { done = good(run(done, ["accept"], 1)); expect(done.players[0]!.delayed).toBe(true); }
  expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
});
