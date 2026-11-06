import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["trish-clue:0:1", "trish-key:0:1"])("lets Trish use %s on two dice in Dreamlands with Sword, Statue and Key", payment => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_07";
  content.investigators.trish_scarborough = { startingLocationId: "space_16", health: 7, sanity: 5, startingClues: 0, startingAssetIds: ["asset_45_automatic"], skills: { lore: 1, influence: 3, observation: 4, strength: 3, will: 2 } };
  content.assets = baseGameAssets; state.players[0]!.assetIds = ["asset_45_automatic" ]; state.players[0]!.skillImprovements.lore = 2;
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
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
  const alteredContent = structuredClone(content); alteredContent.artifacts!.find(a => a.id === "artifact_grotesque_statue")!.engineEffects = [];
  let alteredRolls = 0; const beforeAltered = structuredClone(test);
  expect(executeCommand(test, "host", { type: "RESOLVE_DECISION", decisionId: test.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, alteredContent, { ...fail, rollDie: () => { alteredRolls++; return 6; } }).ok).toBe(false);
  expect(alteredRolls).toBe(0); expect(test).toEqual(beforeAltered);
  for (const mutate of [
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); },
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



it.each(["without-statue", "peer-trish"])("rejects %s before drawing or rolling", variant => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_07";
  content.investigators.trish_scarborough = { startingLocationId: "space_16", health: 7, sanity: 5, startingClues: 0, startingAssetIds: ["asset_45_automatic"], skills: { lore: 1, influence: 3, observation: 4, strength: 3, will: 2 } };
  content.assets = baseGameAssets; state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.assetIds = ["asset_45_automatic"];
  state.players[0]!.artifactIds!.push(sword); if (variant === "peer-trish") { state.players[0]!.artifactIds!.push(statue); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && (variant !== "peer-trish" || id !== statue));
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
