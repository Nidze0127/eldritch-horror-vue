import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("lets Norman reroll Will and use the Statue after failed Lore", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_17";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const rerolled = good(choose(first, ["norman-sanity:0"], 6));
  const lore = good(choose(rerolled, [], 1));
  const reaction = good(choose(lore, [], 1));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const done = good(choose(reaction, [`${statue}:silver-key`], 1));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["norman", "silver-key", "clues", "used", "last-sanity"])("handles Lost Carcosa Norman Statue reaction: %s", mode => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_17", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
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


it.each(["physical", "norman", "used-key", "last-sanity", "tamper"])("handles Lost Carcosa Statue payment boundary: %s", mode => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_17", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  if (mode === "used-key") state.privateState.silverKey!.discountUsedRound = state.turnNumber;
  if (mode === "last-sanity") state.players[0]!.sanity = 1;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], actor = "host") => executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...ctx, rollDie: () => 6 }));
  if (mode === "last-sanity") expect(first.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const lore = good(run(first, [])); const reaction = good(run(lore, []));
  expect(run(reaction, [statue], "guest").ok).toBe(false);
  if (mode === "used-key") expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
  if (mode === "last-sanity") expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:norman`);
  if (mode === "tamper") {
    for (const field of ["gate", "clue", "sword", "statue", "queue", "checkpoint", "usage"] as const) {
      const bad = structuredClone(reaction);
      if (field === "gate") bad.activeGateIds = [];
      if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
      if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
      if (field === "statue") bad.players[0]!.artifactIds!.push(statue);
      if (field === "queue") bad.pendingLocationEncounter!.queue = [];
      if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
      if (field === "usage") bad.privateState.investigatorAbilityUsage!.normanClueSubstitutions = [{ playerId: "host", investigatorId: "norman_withers", round: 1 }];
      const before = structuredClone(bad); let rolls = 0;
      const result = executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: [statue] }, content, { ...ctx, rollDie: () => { rolls++; return 1; } });
      expect(result.ok, field).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0);
    }
    return;
  }
  const option = mode === "norman" ? `${statue}:norman` : statue;
  const done = good(run(reaction, [option]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (mode === "norman" ? 1 : 0));
  expect(done.players[0]!.clues).toBe(mode === "norman" ? 1 : 0);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(mode === "norman" ? [] : ["clue-0"]);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("applies the Sanity loss when no Statue payment is affordable", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_17";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.privateState.silverKey!.discountUsedRound = state.turnNumber;
  state.players[0]!.sanity = 1;
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = good(choose(first));
  const done = good(choose(lore));
  expect(done.players[0]!.defeated).toBe(true);
  expect(done.privateState.usedStatueIds ?? []).not.toContain(statue);
  expect(done.activeGateIds).toContain("gate");
  expect(done.otherWorldDiscardIds).toContain(card);
});
