import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend one physical Clue to reroll two dice in Yuggoth with Sword and Key", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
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




it.each([[6, true, 0], [1, false, 3]] as const)("retains fresh Key reroll and resolves failed Lore after Will %i", (will, delayed, loss) => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const firstContext = { ...spellContext, rollDie: () => will }, fail = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, opts: string[], ctx = fail) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: opts }, content, ctx));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, firstContext));
  const key = choose(first, ["trish-key:0:1"], firstContext); expect(key.privateState.silverKey!.discountUsedRound).toBe(key.turnNumber);
  const lore = choose(key, []); expect(lore.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const done = choose(lore, []);
  expect(!!done.players[0]!.delayed).toBe(delayed); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - loss);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["duplicate-trish", "tree", "sword"])("rejects %s before drawing or rolling", variant => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  if (variant === "duplicate-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  if (variant === "sword") state.privateState.deckOrderById.artifacts!.push(sword);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(rolls).toBe(0);
});
