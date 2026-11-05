import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("lets Norman pay Yuggoth's Clue cost with Sanity while holding Statue, Sword and Key", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_10", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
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

it.each(["gate", "clue", "sword", "statue", "checkpoint", "sanity"])("rejects altered %s before Norman with Statue pays", field => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_10", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const cost = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!cost.ok) throw new Error(cost.error.code);
  const altered = structuredClone(cost.state);
  if (field === "gate") altered.activeGateIds = [];
  if (field === "clue") altered.players[0]!.clues++;
  if (field === "sword" || field === "statue") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== (field === "sword" ? sword : "artifact_grotesque_statue"));
  if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
  if (field === "sanity") altered.players[0]!.sanity--;
  const before = structuredClone(altered);
  expect(executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, ctx).ok).toBe(false);
  expect(altered).toEqual(before);
});

it.each(["physical", "key", "reroll", "close"])("handles Norman and Statue Yuggoth continuation: %s", mode => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_10", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  if (mode === "physical") { content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"]; }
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

it.each(["influence", "lore"])("protects Norman's failed %s loss after a Sanity reroll", branch => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_10", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, branch === "lore" ? success : fail));
  const rolled = good(choose(first, ["norman-sanity:0"], branch === "lore" ? success : fail));
  const next = good(choose(rolled, [], fail));
  const reaction = branch === "lore" ? good(choose(next, [])) : good(choose(next, ["skip"]));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:norman`);
  for (const field of ["gate", "clue", "sword", "statue", "checkpoint", "sanity"]) {
    const altered = structuredClone(reaction);
    if (field === "gate") altered.activeGateIds = [];
    if (field === "clue") altered.players[0]!.clues++;
    if (field === "sword" || field === "statue") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== (field === "sword" ? sword : statue));
    if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
    if (field === "sanity") altered.players[0]!.sanity--;
    const before = structuredClone(altered); expect(executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, fail).ok).toBe(false); expect(altered).toEqual(before);
  }
  expect(executeCommand(reaction, "guest", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, fail).ok).toBe(false);
  const done = good(choose(reaction, [`${statue}:silver-key`]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("pays Statue with Norman Sanity after refusing the Clue cost", () => {
  const branch = "influence";
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_10", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, branch === "lore" ? success : fail));
  const rolled = first;
  const next = good(choose(rolled, [], fail));
  const reaction = branch === "lore" ? good(choose(next, [])) : good(choose(next, ["skip"]));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:norman`);
  for (const field of ["gate", "clue", "sword", "statue", "checkpoint", "sanity"]) {
    const altered = structuredClone(reaction);
    if (field === "gate") altered.activeGateIds = [];
    if (field === "clue") altered.players[0]!.clues++;
    if (field === "sword" || field === "statue") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== (field === "sword" ? sword : statue));
    if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
    if (field === "sanity") altered.players[0]!.sanity--;
    const before = structuredClone(altered); expect(executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, fail).ok).toBe(false); expect(altered).toEqual(before);
  }
  expect(executeCommand(reaction, "guest", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, fail).ok).toBe(false);
  const done = good(choose(reaction, [`${statue}:norman`]));
  expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
