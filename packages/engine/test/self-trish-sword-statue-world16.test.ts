import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend one physical Clue to reroll two dice in Great Hall 16 with Sword, Statue and Key", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  state.players[0]!.skillImprovements.lore = 1;
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  expect(test.activeTest!.dicePool).toBeGreaterThanOrEqual(2);
  expect(test.pendingDecision!.optionIds).toContain("trish-clue:0:1");
  for (const mutate of [
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword && id !== statue); },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== statue); },
    (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
  ]) {
    const changed = structuredClone(test); mutate(changed); const before = structuredClone(changed);
    let rolls = 0; const guarded = { ...fail, rollDie: () => { rolls++; return 1; } };
    expect(choose(changed, ["trish-clue:0:1"], guarded).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before);
  }
  expect(executeCommand(test, "guest", { type: "RESOLVE_DECISION", decisionId: test.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, content, success).ok).toBe(false);
  const rerolled = good(choose(JSON.parse(JSON.stringify(test)), ["trish-clue:0:1"], success));
  expect(rerolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  expect(rerolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  const second = good(choose(rerolled, [], success));
  const done = good(choose(second, [], success));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});



it.each(["key-reroll", "statue", "decline", "sword-only", "peer"])("handles Trish Great Hall 16: %s", mode => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_16", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  state.players[0]!.skillImprovements.lore = 1;
  state.players[0]!.artifactIds!.push(sword, ...(mode === "sword-only" ? [] : [statue]));
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && (mode === "sword-only" || id !== statue));
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  if (mode === "peer") { state.players[0]!.investigatorId = "mark_harrigan"; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  const ctx = (die: number) => ({...spellContext, rollDie: () => die});
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], die = 1) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", {type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options}, content, ctx(die)));
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, ctx(mode === "key-reroll" || mode === "peer" ? 1 : 6));
  if (mode === "peer") { expect(result.ok).toBe(false); return; }
  const first = good(result);
  if (mode === "key-reroll") {
    const used = choose(first, ["trish-key:0:1"]);
    expect(used.privateState.silverKey!.discountUsedRound).toBe(1);
    const cost = choose(used, []); expect(cost.pendingDecision!.optionIds).not.toContain("accept-silver-key");
    const done = choose(cost, ["accept"]); expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
    expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); return;
  }
  const lore = choose(first, [], 1);
  expect(lore.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const rerolled = choose(lore, ["silver-key-reroll:0"], 1);
  if (mode === "sword-only") { const done = choose(rerolled, []); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1); return; }
  const reaction = choose(rerolled, []);
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const done = choose(reaction, [mode === "decline" ? "skip" : `${statue}:silver-key`]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (mode === "decline" ? 1 : 0));
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["discount", "free"])("keeps Key rerolls and Statue payment distinct: %s", mode => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_16", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = {...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")!};
  state.players[0]!.skillImprovements.lore = 1; state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{id:"clue-0", locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = (die: number) => ({...spellContext, rollDie: () => die});
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], die: number) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", {type:"RESOLVE_DECISION", decisionId:s.pendingDecision!.id, selectedOptionIds:options}, content, ctx(die)));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx(6)));
  const used = choose(first, [mode === "discount" ? "trish-key:0:1" : "silver-key-reroll:0"], 6);
  const lore = choose(used, [], 1);
  expect(lore.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const reaction = choose(lore, [], 1);
  if (mode === "discount") {
    expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
    expect(reaction.pendingDecision!.optionIds).toContain(statue);
    const done = choose(reaction, [statue], 1);
    expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
    expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  }
});
