import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("lets Norman pay Great Hall's Clue cost with Sanity while holding Sword, Statue and Key", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_11", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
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
  expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["gate", "clue", "held-clue", "usage", "sword", "statue", "checkpoint", "sanity"])("rejects altered %s before Norman pays", field => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_11", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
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
  if (field === "sword") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== sword && id !== statue);
  if (field === "statue") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== statue);
  if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
  if (field === "sanity") altered.players[0]!.sanity--;
  const before = structuredClone(altered);
  let rolls = 0;
  expect(executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, {...ctx, rollDie: () => { rolls++; return 1; }}).ok).toBe(false);
  expect(rolls).toBe(0);
  expect(altered).toEqual(before);
});

it.each(["physical", "key", "reroll", "close"])("handles Norman Great Hall continuation: %s", mode => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_11", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  if (mode === "physical") { content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"]; }
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const ctx = { ...spellContext, rollDie: () => mode === "close" ? 6 : 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  if (mode === "reroll") current = choose(current, ["norman-sanity:0"]);
  current = choose(current, []);
  if (mode === "close") { current = choose(current, []); expect(current.activeGateIds).toEqual([]); expect(current.privateState.deckOrderById.gates).toContain("gate"); }
  else {
    if (mode === "reroll") expect(current.pendingDecision!.optionIds).not.toContain("accept-norman");
    current = choose(current, [mode === "physical" ? "accept" : "accept-silver-key"]);
    if (mode === "physical") { expect(current.players[0]!.clues).toBe(0); expect(current.privateState.tokenPoolById.clue_discard).toContain("clue-0"); }
    else expect(current.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(current.activeGateIds).toEqual(["gate"]);
  }
  expect(current.otherWorldDiscardIds).toEqual([card]);
});

it("uses Key reroll before failing Will and delaying Norman", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_11", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 6}));
  const will = good(executeCommand(start, "host", {type:"RESOLVE_DECISION", decisionId:start.pendingDecision!.id, selectedOptionIds:[]}, content, {...spellContext, rollDie: () => 1}));
  expect(will.activeTest!.dicePool).toBe(4);
  const changed = good(executeCommand(JSON.parse(JSON.stringify(will)), "host", {type:"RESOLVE_DECISION", decisionId:will.pendingDecision!.id, selectedOptionIds:["silver-key-reroll:0"]}, content, {...spellContext, rollDie: () => 1}));
  expect(changed.activeTest!.silverKeyRerollUsed).toBe(true);
  expect(changed.pendingDecision!.optionIds).toContain("norman-sanity:0");
  expect(changed.privateState.silverKey!.discountUsedRound).toBeUndefined();
  const failure = good(executeCommand(changed, "host", {type:"RESOLVE_DECISION", decisionId:changed.pendingDecision!.id, selectedOptionIds:[]}, content, spellContext));
  const done = failure;
  expect(done.players[0]!.delayed).toBe(true);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("does not offer Norman Sanity spending at one Sanity with Statue", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_11", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.sanity = 1;
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const cost = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!cost.ok) throw new Error(cost.error.code);
  expect(cost.state.pendingDecision!.optionIds).not.toContain("accept-norman");
  expect(cost.state.pendingDecision!.optionIds).toContain("accept-silver-key");
});
