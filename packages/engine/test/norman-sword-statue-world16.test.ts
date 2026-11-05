import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("lets Norman pay Great Hall 16 Clue cost with Sanity while holding Sword, Statue and Key", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_16", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const cost = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!cost.ok) throw new Error(cost.error.code);
  expect(cost.state.pendingDecision!.optionIds).toContain("accept-norman");
  const restored = JSON.parse(JSON.stringify(cost.state));
  const done = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["accept-norman"] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});


it.each(["gate", "clue", "held-clue", "usage", "sword", "statue", "checkpoint", "sanity"])("rejects altered %s before Norman pays", field => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_16", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const cost = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!cost.ok) throw new Error(cost.error.code);
  const altered = structuredClone(cost.state);
  if (field === "gate") altered.activeGateIds = [];
  if (field === "clue") altered.players[0]!.clues++;
  if (field === "held-clue") altered.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "usage") altered.privateState.investigatorAbilityUsage!.normanClueSubstitutions = [{ playerId: "host", investigatorId: "norman_withers", round: 1 }];
  if (field === "sword") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== sword);
  if (field === "statue") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== statue);
  if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
  if (field === "sanity") altered.players[0]!.sanity--;
  const before = structuredClone(altered);
  let rolls = 0;
  expect(executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, {...ctx, rollDie: () => { rolls++; return 1; }}).ok).toBe(false);
  expect(rolls).toBe(0);
  expect(altered).toEqual(before);
});



it.each(["norman", "silver-key", "clues", "used", "last-sanity"])("handles Norman Statue reaction: %s", mode => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_16", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  if (mode === "last-sanity") state.players[0]!.sanity = 1;
  if (mode === "clues") { content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"]; }
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], die = 1) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  let lore = good(run(first, []));
  if (mode === "used") lore = good(run(lore, ["norman-sanity:0"]));
  const reaction = good(run(lore, []));
  if (mode === "used" || mode === "last-sanity") expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:norman`);
  const selection = mode === "used" || mode === "last-sanity" ? "silver-key" : mode;
  expect(reaction.pendingDecision!.optionIds).toContain(selection === "clues" ? statue : `${statue}:${selection}`);
  const option = selection === "clues" ? statue : `${statue}:${selection}`;
  const foreign = executeCommand(reaction, "guest", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [option] }, content, spellContext);
  expect(foreign.ok).toBe(false);
  const done = good(run(reaction, [option]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (mode === "norman" || mode === "used" ? 1 : 0));
  expect(done.privateState.usedStatueIds).toContain(statue);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(selection === "silver-key" ? 1 : undefined);
  if (mode === "clues") expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("admits Norman with Sword without Statue and rejects changed card before dice", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_16", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }).ok).toBe(true);
  content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  let rolls = 0; const before = structuredClone(state);
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(state).toEqual(before);
});
