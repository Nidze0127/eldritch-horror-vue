import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("lets Norman reroll in The Past and closes the physical Gate", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const choose = (s: typeof state, ids: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => 6 });
  const reroll = choose(start.state, ["norman-sanity:0"]); if (!reroll.ok) throw new Error(reroll.error.code);
  expect(reroll.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  const offer = choose(reroll.state, []); if (!offer.ok) throw new Error(offer.error.code);
  const done = choose(offer.state, ["skip"]); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it("spends a physical Clue and rejects a tampered checkpoint", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const choose = (s: typeof state, ids: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => 6 });
  const bad = structuredClone(start.state); delete bad.privateState.silverKeyEncounter;
  expect(choose(bad, ["die-0"]).ok).toBe(false);
  const reroll = choose(start.state, ["die-0"]); if (!reroll.ok) throw new Error(reroll.error.code);
  expect(reroll.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(reroll.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
  const offer = choose(reroll.state, []); if (!offer.ok) throw new Error(offer.error.code);
  const done = choose(offer.state, ["skip"]); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it("keeps Norman substitution once per round through Strength and rejects tampering", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!start.ok) throw new Error(start.error.code);
  const choose = (s: typeof state, ids: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => 1 });
  const used = choose(start.state, ["norman-sanity:0"]); if (!used.ok) throw new Error(used.error.code);
  for (const field of ["key", "sword", "statue", "sanity", "gate"]) {
    const bad = structuredClone(used.state);
    if (field === "key") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_the_silver_key");
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "statue") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue");
    if (field === "sanity") bad.players[0]!.sanity += 1;
    if (field === "gate") bad.activeGateIds = [];
    expect(choose(bad, []).ok).toBe(false);
  }
  const strength = choose(used.state, []); if (!strength.ok) throw new Error(strength.error.code);
  expect(strength.state.activeTest!.skill).toBe("strength");
  expect(strength.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const done = choose(strength.state, []); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.health).toBe(0);
  expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});it("uses the Silver Key discount to reroll in The Past with Sword and Statue and closes the bound Gate", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["silver-key-discount:0"] };
  const missingStatue = structuredClone(start.state); missingStatue.players[0]!.artifactIds = missingStatue.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); expect(executeCommand(missingStatue, "host", command, content, spellContext).ok).toBe(false);
  const bad = structuredClone(start.state); delete bad.privateState.silverKeyEncounter;
  expect(executeCommand(bad, "host", command, content, spellContext).ok).toBe(false);
  const reroll = executeCommand(start.state, "host", command, content, { ...spellContext, rollDie: () => 6 });
  if (!reroll.ok) throw new Error(reroll.error.code);
  expect(reroll.state.players[0]!.clues).toBe(1); expect(reroll.state.privateState.silverKey!.discountUsedRound).toBe(1);
  const offer = executeCommand(reroll.state, "host", { type: "RESOLVE_DECISION", decisionId: reroll.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext);
  if (!offer.ok) throw new Error(offer.error.code);
  const done = executeCommand(offer.state, "host", { type: "RESOLVE_DECISION", decisionId: offer.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, spellContext);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done.state, "host", command, content, spellContext).ok).toBe(false);
});


it("delays to gain two physical Clues before closing the Gate", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.clues = 0; state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const offer = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!offer.ok) throw new Error(offer.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: offer.state.pendingDecision!.id, selectedOptionIds: ["accept"] };
  for (const field of ["gate", "queue", "clue", "sword", "checkpoint"]) {
    const bad = structuredClone(offer.state);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "clue") bad.privateState.tokenPoolById.clues = ["clue-0", "clue-0"];
    if (field === "sword") bad.privateState.deckOrderById.artifacts!.push(sword);
    if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
    expect(executeCommand(bad, "host", command, content, ctx).ok).toBe(false);
  }
  expect(executeCommand(offer.state, "guest", command, content, ctx).ok).toBe(false);
  const done = executeCommand(JSON.parse(JSON.stringify(offer.state)), "host", command, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.delayed).toBe(true); expect(done.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  expect(done.state.activeGateIds).toEqual([]); expect(done.state.privateState.deckOrderById.gates).toContain("gate"); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each([1, 6])("resolves failed Influence and Strength %i without closing the Gate", die => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0"];
  state.players[0]!.health = 5; state.players[0]!.clues = 0; state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!first.ok) throw new Error(first.error.code + ": " + first.error.message);
  const second = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }); if (!second.ok) throw new Error(second.error.code + ": " + second.error.message);
  const done = executeCommand(second.state, "host", { type: "RESOLVE_DECISION", decisionId: second.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.health).toBe(die === 1 ? 0 : 5); expect(Boolean(done.state.pendingDefeat)).toBe(die === 1);
  expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});



it.each(["duplicate", "foreign", "tree", "trish"])("rejects %s before drawing with Sword and Statue", variant => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_05";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
  if (variant === "trish") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.investigatorId = "trish_scarborough"; }
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push(statue);
  if (variant === "foreign") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_the_pallid_mask"]; }
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(state).toEqual(before); expect(rolls).toBe(0);
});
