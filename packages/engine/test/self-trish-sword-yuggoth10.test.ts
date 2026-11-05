import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend one physical Clue to reroll two dice in Yuggoth with Sword and Key", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_10";
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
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
    expect(choose(changed, ["trish-clue:0:1"]).ok).toBe(false); expect(changed).toEqual(before);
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


it("requires a physical Clue for Yuggoth's cost after Trish uses the Key discount", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_10";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const rerolled = good(choose(first, ["trish-key:0:1"]));
  const cost = good(choose(rerolled, []));
  expect(cost.pendingDecision!.optionIds).not.toContain("accept-silver-key");
  const done = good(choose(cost, ["accept"]));
  expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("starts fresh reroll options for Lore and applies its failed Sanity loss", () => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_10";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const success = { ...spellContext, rollDie: () => 6 }, fail = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, success));
  const one = good(choose(first, ["silver-key-reroll:0"], success));
  const second = good(choose(one, [], fail));
  expect(second.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  expect(second.pendingDecision!.optionIds).toContain("trish-key:0:1");
  const done = good(choose(second, []));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
