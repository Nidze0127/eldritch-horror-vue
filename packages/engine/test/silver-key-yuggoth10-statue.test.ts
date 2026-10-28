import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("prevents Yuggoth 10 Sanity loss with the Key and Statue", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_10";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, actor: string, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const second = good(run(first, "host", []));
  const reaction = good(run(second, "host", ["skip"]));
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

function setup() {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_10";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die = 1) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const start = (die = 1) => good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => die }));
  return { state, content, statue, card, good, run, start };
}

it("pays Yuggoth 10's Clue cost with the Key without consuming the Statue", () => {
  const { state, statue, card, good, run, start } = setup();
  const cost = good(run(start(), []));
  const done = good(run(cost, ["accept-silver-key"]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.privateState.usedStatueIds ?? []).not.toContain(statue);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each([1, 6])("handles successful Influence and Lore roll %i", (die) => {
  const { state, statue, card, good, run, start } = setup();
  const lore = good(run(start(6), [], die));
  let done = good(run(lore, []));
  if (die === 1) {
    expect(done.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
    done = good(run(done, [`${statue}:silver-key`]));
    expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
    expect(done.activeGateIds).toEqual(["gate"]);
  } else expect(done.activeGateIds).toEqual([]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("uses Norman's Sanity substitution when the Key discount is exhausted", () => {
  const { state, content, statue, card, good, run, start } = setup();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators!, norman_withers: content.investigators!.mark_harrigan! };
  state.privateState.silverKey!.discountUsedRound = 1;
  const cost = good(run(start(), []));
  const reaction = good(run(cost, ["skip"]));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:norman`);
  const done = good(run(reaction, [`${statue}:norman`]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity! - 1);
  expect(done.privateState.investigatorAbilityUsage?.normanClueSubstitutions).toHaveLength(1);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("rejects altered card content and restored queue before any effect", () => {
  const { state, content, good, run, start } = setup();
  const cost = good(run(start(), []));
  const corrupt = structuredClone(cost);
  corrupt.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  expect(run(corrupt, ["skip"]).ok).toBe(false);
  content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === "encounter_other_world_10" ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  expect(run(cost, ["skip"]).ok).toBe(false);
  let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0);
});
