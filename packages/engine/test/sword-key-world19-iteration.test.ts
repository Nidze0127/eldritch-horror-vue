import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("resolves City 19 with Sword and Key, gaining physical Clues before closing the Gate", () => {
  const { state, content } = keyWorldFixture();
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_19";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const lore = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  expect(lore.ok).toBe(true);
  if (!lore.ok) return;
  expect(lore.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  const done = executeCommand(lore.state, "host", { type: "RESOLVE_DECISION", decisionId: lore.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  expect(done.ok).toBe(true);
  if (!done.ok) return;
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});



it("allows the Statue to prevent the failed Influence loss on Other World 19", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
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
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["norman", "trish", "foreign", "duplicate", "tree"])("rejects unsupported %s before drawing", field => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_19";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  if (field === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (field === "trish") state.players[0]!.investigatorId = "trish_scarborough";
  if (field === "foreign") { state.players[0]!.artifactIds = state.players[0]!.artifactIds!.filter(id => id !== sword); state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = [sword]; }
  if (field === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (field === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(rolls).toBe(0);
});

it.each(["gate", "checkpoint", "sword", "queue"])("rejects altered %s at the Lore decision", field => {
  const { state, content } = keyWorldFixture();
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_19";
  state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const lore = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!lore.ok) throw new Error(lore.error.code);
  const altered = structuredClone(lore.state);
  if (field === "gate") altered.activeGateIds = [];
  if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
  if (field === "sword") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== sword);
  if (field === "queue") altered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  const before = structuredClone(altered);
  expect(executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: [] }, content, ctx).ok).toBe(false);
  expect(altered).toEqual(before);
});

it.each(["die-0", "silver-key-discount:0"])("pays for the Lore reroll using %s after gaining Clues", option => {
  const { state, content } = keyWorldFixture();
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_19";
  state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const run = (s: typeof state, options: string[], die: number) => executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }); if (!start.ok) throw new Error(start.error.code);
  const lore = run(start.state, [], 1); if (!lore.ok) throw new Error(lore.error.code);
  expect(lore.state.pendingDecision!.optionIds).toContain(option);
  const rolled = run(lore.state, [option], 6); if (!rolled.ok) throw new Error(rolled.error.code);
  expect(rolled.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(option === "die-0" ? 1 : 2);
  expect(rolled.state.privateState.silverKey!.discountUsedRound).toBe(option === "die-0" ? undefined : 1);
  if (option === "die-0") expect(rolled.state.privateState.tokenPoolById.clue_discard).toHaveLength(1);
  const done = run(rolled.state, [], 6); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});





it.each([6, 1])("conserves gained Clues and resolves the nested Lore result %i", die => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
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
  const sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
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
