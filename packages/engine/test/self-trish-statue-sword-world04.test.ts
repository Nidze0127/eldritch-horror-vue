import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend one physical Clue to reroll two dice in Lost Carcosa with Sword, Statue and Key", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  content.investigators.trish_scarborough = { startingLocationId: "space_16", health: 7, sanity: 5, startingClues: 0, startingAssetIds: ["asset_45_automatic"], skills: { lore: 1, influence: 3, observation: 4, strength: 3, will: 2 } };
  content.assets = baseGameAssets; state.players[0]!.assetIds = ["asset_45_automatic" ]; state.players[0]!.skillImprovements.lore = 2;
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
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
  const alteredContent = structuredClone(content);
  alteredContent.otherWorldEncounters = alteredContent.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  let treeRolls = 0;
  const treeBefore = structuredClone(test);
  expect(executeCommand(test, "host", { type: "RESOLVE_DECISION", decisionId: test.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, alteredContent, { ...fail, rollDie: () => { treeRolls++; return 1; } }).ok).toBe(false);
  expect(treeRolls).toBe(0); expect(test).toEqual(treeBefore);
  for (const mutate of [
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); },
    (s: typeof state) => { s.privateState.deckOrderById.artifacts!.push("artifact_grotesque_statue"); },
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
  const done = good(choose(second, ["skip"], success));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});




it("spends the Key discount once and preserves the Gate when both tests fail", () => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_04";
  state.ancientOneId = "azathoth"; state.doom = 10;
  content.investigators.trish_scarborough = { startingLocationId: "space_16", health: 7, sanity: 5, startingClues: 0, startingAssetIds: ["asset_45_automatic"], skills: { lore: 1, influence: 3, observation: 4, strength: 3, will: 2 } };
  content.assets = baseGameAssets; state.players[0]!.assetIds = ["asset_45_automatic" ]; state.players[0]!.skillImprovements.lore = 2;
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const paid = choose(start, ["trish-key:0:1"]); expect(paid.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(paid.players[0]!.clues).toBe(0);
  const influence = choose(paid, []); expect(influence.pendingDecision!.optionIds).not.toContain("trish-key:0:1");
  const done = choose(influence, []); expect(done.doom).toBe(9); expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});
