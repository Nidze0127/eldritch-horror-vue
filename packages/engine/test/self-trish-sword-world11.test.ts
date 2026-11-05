import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend one physical Clue to reroll two dice in Great Hall with Sword and Key", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  expect(test.pendingDecision!.optionIds).toContain("trish-clue:0:1");
  for (const mutate of [
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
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


it("keeps the Key discount separate from the Great Hall cost after Trish rerolls", () => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const rerolled = choose(first, ["trish-key:0:1"]); expect(rerolled.activeTest!.dice.slice(0, 2)).toEqual([1, 1]);
  expect(rerolled.privateState.silverKey!.discountUsedRound).toBe(1);
  const cost = choose(rerolled, []); expect(cost.pendingDecision!.optionIds).not.toContain("accept-silver-key");
  const done = choose(cost, ["accept"]); expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it("offers a fresh Key reroll on Will and delays after failure", () => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const success = { ...spellContext, rollDie: () => 6 }, fail = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const lore = good(resolveOtherWorldEncounter(state, "host", "gate", content, success));
  const used = choose(lore, ["silver-key-reroll:0"], success); const will = choose(used, []);
  expect(will.pendingDecision!.optionIds).toContain("trish-key:0:1"); expect(will.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const rerolled = choose(will, ["trish-key:0:1"]); const done = choose(rerolled, []);
  expect(done.players[0]!.delayed).toBe(true); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("gives Amnesia when Trish declines the failed Lore payment", () => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const cost = choose(first, []); const done = choose(cost, ["skip"]);
  expect(done.players[0]!.conditionIds).toContain("condition_amnesia_01"); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

