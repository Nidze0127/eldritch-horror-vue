import { baseGameInvestigators } from "../../content/src/investigators.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("lets Norman spend Sanity on a reroll and use the Key for Statue prevention on Yuggoth 13", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_13", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const rerolled = run(first, ["norman-sanity:0"]);
  expect(rerolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  const lore = run(rerolled, []);
  const reaction = run(lore, []);
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const done = run(reaction, [`${statue}:silver-key`]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["physical", "norman", "used-key", "last-sanity", "tamper"])("handles Norman Statue payment boundary: %s", mode => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_13", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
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
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  if (mode === "last-sanity") expect(first.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const lore = good(run(first, [])); const reaction = good(run(lore, []));
  expect(run(reaction, [statue], "guest").ok).toBe(false);
  if (mode === "used-key") expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
  if (mode === "last-sanity") expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:norman`);
  if (mode === "tamper") {
    for (const field of ["gate", "clue", "sword", "statue", "queue"] as const) {
      const bad = structuredClone(reaction);
      if (field === "gate") bad.activeGateIds = [];
      if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
      if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
      if (field === "statue") bad.players[0]!.artifactIds!.push(statue);
      if (field === "queue") bad.pendingLocationEncounter!.queue = [];
      const before = structuredClone(bad); expect(run(bad, [statue]).ok, field).toBe(false); expect(bad).toEqual(before);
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
