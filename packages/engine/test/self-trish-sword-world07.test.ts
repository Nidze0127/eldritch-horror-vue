import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["trish-clue:0:1", "trish-key:0:1"])("lets Trish use %s on two dice in Dreamlands with Sword and Key without Statue", payment => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_07";
  content.investigators.trish_scarborough = { startingLocationId: "space_16", health: 7, sanity: 5, startingClues: 0, startingAssetIds: ["asset_45_automatic"], skills: { lore: 1, influence: 3, observation: 4, strength: 3, will: 2 } };
  content.assets = baseGameAssets; state.players[0]!.assetIds = ["asset_45_automatic" ]; state.players[0]!.skillImprovements.lore = 2;
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  expect(test.activeTest!.dicePool).toBe(2); expect(test.pendingDecision!.optionIds).toContain(payment);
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
  const rerolled = good(choose(JSON.parse(JSON.stringify(test)), [payment], success));
  expect(rerolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  expect(rerolled.activeTest!.dicePool).toBe(2); expect(rerolled.players[0]!.clues).toBe(payment.startsWith("trish-key") ? 1 : 0);
  expect(rerolled.privateState.tokenPoolById.clue_discard ?? []).toEqual(payment.startsWith("trish-key") ? [] : ["clue-0"]);
  expect(rerolled.privateState.silverKey!.discountUsedRound).toBe(payment.startsWith("trish-key") ? 1 : undefined);
  const second = good(choose(rerolled, [], success));
  const done = good(choose(second, [], success));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});



it.each(["duplicate-trish", "duplicate-sword", "altered-tree"])('rejects %s for self Trish before rolling', kind => {
 const fixture = keyWorldFixture(); const state = fixture.state, content = structuredClone(fixture.content);
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[0]!.investigatorId = "trish_scarborough";
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 if (kind === "duplicate-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
 if (kind === "duplicate-sword") state.players[0]!.artifactIds!.push(sword);
 if (kind === "altered-tree") { const c = content.otherWorldEncounters!.find(c => c.id === card)!; c.sections.initial = { kind: "effects", effects: [] }; }
 let rolls = 0; const before = structuredClone(state);
 const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
 expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it("applies Hallucinations and Delay after self Trish fails Will", () => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_07", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[0]!.investigatorId = "trish_scarborough";
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 const ctx = { ...spellContext, rollDie: () => 1 }; let r = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!r.ok) throw new Error(r.error.code);
 while (r.state.pendingDecision) { const d = r.state.pendingDecision; r = executeCommand(JSON.parse(JSON.stringify(r.state)), "host", { type: "RESOLVE_DECISION", decisionId: d.id, selectedOptionIds: d.optionIds.includes("accept") ? ["accept"] : [] }, content, ctx); if (!r.ok) throw new Error(r.error.code); }
 expect(r.state.players[0]!.delayed).toBe(true); expect(r.state.players[0]!.conditionIds).toContain("condition_hallucinations_01"); expect(r.state.activeGateIds).toEqual(["gate"]); expect(r.state.otherWorldDiscardIds).toEqual([card]);
});
