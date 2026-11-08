import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend a physical Clue and then use the Key for Statue prevention", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_17";
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = success) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const rolled = choose(start, ["trish-clue:0:1"]);
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  expect(rolled.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  const second = choose(rolled, [], fail);
  const reaction = choose(second, [], fail);
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const done = choose(reaction, [`${statue}:silver-key`]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it("keeps the physical Clue for Statue after Trish uses the Key discount", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_17";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], die: number, actor = "host") => executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const rerolled = good(run(start, ["trish-key:0:1"], 6));
  const lore = good(run(rerolled, [], 1)); const reaction = good(run(lore, [], 1));
  expect(reaction.pendingDecision!.optionIds).toContain(statue);
  expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
  expect(run(reaction, [statue], 1, "guest").ok).toBe(false);
  for (const field of ["gate", "clue", "sword", "statue", "checkpoint"] as const) {
    const bad = structuredClone(reaction);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "statue") bad.players[0]!.artifactIds!.push(statue);
    if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
    const before = structuredClone(bad); let rolls = 0;
    const result = executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: [statue] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
    expect(result.ok, field).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  const done = good(run(reaction, [statue], 1));
  expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [statue] }, content, spellContext).ok).toBe(false);
});
