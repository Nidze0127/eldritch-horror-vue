import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("allows Sword and Statue to prevent the failed Observation loss on Other World 12", () => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(statue, "artifact_sword_of_saint_jerome");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_sword_of_saint_jerome");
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
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});



it.each(["delay", "close", "paranoia", "tamper"])("resolves Lost Carcosa 12 %s with Sword and Statue", branch => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(statue, "artifact_sword_of_saint_jerome");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_sword_of_saint_jerome");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => branch === "delay" || branch === "tamper" ? 1 : 6 }));
  const next = good(run(initial, [], branch === "paranoia" ? 1 : 6));
  if (branch === "tamper") {
    next.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    expect(run(next, ["accept"], 1).ok).toBe(false);
    return;
  }
  const done = good(run(next, branch === "delay" ? ["accept"] : [], 1));
  expect(done.otherWorldDiscardIds).toEqual([card]);
  if (branch === "delay") { expect(done.players[0]!.delayed).toBe(true); expect(done.activeGateIds).toEqual(["gate"]); }
  if (branch === "close") { expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); }
  if (branch === "paranoia") { expect(done.players[0]!.conditionIds).toContain("condition_paranoia_01"); expect(done.activeGateIds).toEqual(["gate"]); }
});

it("charges a physical Clue and protects the checkpoint with Statue", () => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!first.ok) throw new Error(first.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: first.state.pendingDecision!.id, selectedOptionIds: ["die-0"] };
  for (const field of ["checkpoint", "gate", "queue", "sword", "clue"]) {
    const bad = structuredClone(first.state);
    if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
    if (field === "gate") bad.activeGateIds = [];
    if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "sword") bad.privateState.deckOrderById.artifacts!.push(sword);
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    expect(executeCommand(bad, "host", command, content, spellContext).ok).toBe(false);
  }
  expect(executeCommand(first.state, "guest", command, content, spellContext).ok).toBe(false);
  const paid = executeCommand(JSON.parse(JSON.stringify(first.state)), "host", command, content, { ...spellContext, rollDie: () => 6 });
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(paid.state.players[0]!.clues).toBe(0);
  expect(executeCommand(paid.state, "host", command, content, spellContext).ok).toBe(false);
});


it("uses Silver Key free rerolls on both tests with Statue", () => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], die: number) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die }));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const rerolled = run(first, ["silver-key-reroll:0"], 6);
  expect(rerolled.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  const lore = run(rerolled, [], 1);
  expect(lore.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const second = run(lore, ["silver-key-reroll:0"], 6);
  const done = run(second, [], 6);
  expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
});

it.each(["physical", "norman"])("uses %s payment for Statue after the Key discount is exhausted", payment => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_12";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.privateState.silverKey!.discountUsedRound = state.turnNumber; holdSpell(state, "spell_feed_the_mind_01");
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => 1 });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const lore = good(run(first, [])); const reaction = good(run(lore, ["skip"]));
  const option = payment === "physical" ? statue : `${statue}:norman`; expect(reaction.pendingDecision!.optionIds).toContain(option);
  const done = good(run(reaction, [option]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity! - (payment === "norman" ? 1 : 0)); expect(done.players[0]!.clues).toBe(payment === "physical" ? 0 : 1);
  if (payment === "physical") expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0"); else expect(done.privateState.investigatorAbilityUsage?.normanClueSubstitutions).toHaveLength(1); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each([false, true])("supports Norman's once-round Sanity reroll with Statue=%s", withStatue => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_12";
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  state.players[0]!.artifactIds!.push(sword, ...(withStatue ? [statue] : [])); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && (!withStatue || id !== statue));
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die = 1) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  expect(first.pendingDecision!.optionIds).toContain("norman-sanity:0");
  const changed = structuredClone(first); changed.players[0]!.sanity!--; expect(run(changed, ["norman-sanity:0"]).ok).toBe(false);
  const rolled = good(run(first, ["norman-sanity:0"], 6)); expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity! - 1);
  const lore = good(run(rolled, [], 1)); expect(lore.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  expect(lore.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
});
