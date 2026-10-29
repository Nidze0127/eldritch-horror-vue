import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("allows the Statue to prevent the failed Influence loss on Other World 19", () => {
  const { state, content } = keyWorldFixture();
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_19";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const lore = good(run(initial, [], 1));
  const reaction = good(run(lore, ["skip"], 1));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const foreign = executeCommand(JSON.parse(JSON.stringify(reaction)), "guest", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, { ...spellContext, rollDie: () => 1 });
  expect(foreign.ok).toBe(false);
  const done = good(run(reaction, [`${statue}:silver-key`], 1));
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.privateState.usedStatueIds).toContain(statue);
  expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, spellContext).ok).toBe(false);
  expect(done.players[0]!.conditionIds.filter(id => id === "condition_paranoia_01")).toHaveLength(1);
  expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, spellContext).ok).toBe(false);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});





it.each([6, 1])("conserves gained Clues and resolves the nested Lore result %i", die => {
  const { state, content } = keyWorldFixture();
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_19";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], roll: number) => executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => roll });
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = good(run(initial, [], die));
  expect(lore.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  const altered = structuredClone(lore); altered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  expect(run(altered, [], die).ok).toBe(false);
  const next = good(run(lore, [], die));
  const done = die === 1 ? good(run(next, [`${statue}:silver-key`], 1)) : next;
  expect(done.activeGateIds).toEqual(die === 6 ? [] : ["gate"]);
  if (die === 6) expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("accepts Delay instead of the Paranoia and Sanity loss", () => {
  const { state, content } = keyWorldFixture();
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_19";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[]) => executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(run(initial, []));
  const done = good(run(choice, ["accept"]));
  expect(done.players[0]!.delayed).toBe(true);
  expect(done.players[0]!.conditionIds ?? []).not.toContain("condition_paranoia_01");
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});
