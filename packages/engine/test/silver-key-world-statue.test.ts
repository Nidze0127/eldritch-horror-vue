import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("offers Statue prevention with the Silver Key during Other World 14", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const card = "encounter_other_world_14";
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const decline = executeCommand(initial.state, "host", { type: "RESOLVE_DECISION", decisionId: initial.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, { ...spellContext, rollDie: () => 1 });
  if (!decline.ok) throw new Error(decline.error.code);
  const failed = executeCommand(decline.state, "host", { type: "RESOLVE_DECISION", decisionId: decline.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 });
  if (!failed.ok) throw new Error(failed.error.code);
  expect(failed.state.pendingDecision?.optionIds).toContain(`${statue}:silver-key`);
});


it("restores the reaction, spends the Key discount once, and applies only Health loss", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const run = (s: typeof state, actor: string, selections: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: selections }, content, { ...spellContext, rollDie: () => 1 });
  const draw = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!draw.ok) throw new Error(draw.error.code);
  const test = run(draw.state, "host", ["skip"]); if (!test.ok) throw new Error(test.error.code);
  const reaction = run(test.state, "host", []); if (!reaction.ok) throw new Error(reaction.error.code);
  expect(run(reaction.state, "guest", [`${statue}:silver-key`]).ok).toBe(false);
  const corrupt = structuredClone(reaction.state); corrupt.activeGateIds = [];
  expect(run(corrupt, "host", [`${statue}:silver-key`]).ok).toBe(false);
  const paid = run(reaction.state, "host", [`${statue}:silver-key`]); if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.health).toBe(state.players[0]!.health! - 1);
  expect(paid.state.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(paid.state.privateState.usedStatueIds).toContain(statue);
  expect(paid.state.activeGateIds).toEqual(["gate"]);
  expect(paid.state.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: reaction.state.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, spellContext).ok).toBe(false);
});

it.each(["unsupported", "definition", "clues"])("rejects %s before drawing or rolling", kind => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const id = kind === "unsupported" ? "encounter_other_world_08" : "encounter_other_world_14";
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...deck.filter(x => x !== id)];
  if (kind === "definition") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === id ? { ...c, sections: { ...c.sections, initial: { kind: "effects", effects: [] } } } : c);
  if (kind === "clues") state.players[0]!.clues = 1;
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each(["source", "ledger", "queue"])("rejects reaction checkpoint %s tampering", kind => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => 1 });
  const reaction = good(run(good(run(good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext)), ["skip"])), []));
  if (kind === "source") reaction.players[0]!.artifactIds = reaction.players[0]!.artifactIds!.filter(id => id !== statue);
  if (kind === "ledger") reaction.privateState.silverKey!.discountUsedRound = 1;
  if (kind === "queue") reaction.pendingLocationEncounter!.queue = [];
  const before = structuredClone(reaction); expect(run(reaction, [`${statue}:silver-key`]).ok).toBe(false); expect(reaction).toEqual(before);
});

it.each(["decline", "paid", "close"])("completes the %s branch with Statue held", branch => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
  state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die = 1) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const drawn = good(resolveOtherWorldEncounter(state, "host", "gate", content, spellContext));
  const tested = good(run(drawn, branch === "paid" ? ["accept-silver-key"] : ["skip"], branch === "close" ? 6 : 1));
  const done = tested.pendingDecision ? good(run(tested, [])) : tested;
  if (branch === "close") { expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]); return; }
  if (branch === "paid") { expect(done.privateState.silverKey!.discountUsedRound).toBe(1); expect(done.pendingDecision?.optionIds ?? []).not.toContain(`${statue}:silver-key`); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity! - 1); }
  else { expect(done.pendingDecision!.optionIds).toContain(`${statue}:silver-key`); const declined = good(run(done, ["skip"])); expect(declined.players[0]!.sanity).toBe(state.players[0]!.sanity! - 1); expect(declined.privateState.usedStatueIds ?? []).not.toContain(statue); }
});
