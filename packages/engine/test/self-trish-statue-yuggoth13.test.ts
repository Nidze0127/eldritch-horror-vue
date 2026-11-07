import { baseGameInvestigators } from "../../content/src/investigators.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("lets Trish use the Key for Statue prevention in Yuggoth", () => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_13";
 content.investigators.trish_scarborough = baseGameInvestigators.find(i => i.id === "trish_scarborough")!;
  content.assets = baseGameAssets; state.players[0]!.assetIds = ["asset_45_automatic"];
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, options: string[]) => good(executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const lore = choose(first, []); const reaction = choose(lore, []);
 expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
 const done = choose(reaction, [`${statue}:silver-key`]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
 expect(done.privateState.silverKey!.discountUsedRound).toBe(state.turnNumber);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("spends a physical Clue for two rerolls and closes the Gate with Statue held", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  content.investigators.trish_scarborough = baseGameInvestigators.find(i => i.id === "trish_scarborough")!;
  content.assets = baseGameAssets; state.players[0]!.assetIds = ["asset_45_automatic"];
  state.players[0]!.investigatorId = "trish_scarborough";
  const statue = "artifact_grotesque_statue"; state.players[0]!.artifactIds!.push(sword, statue);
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
  expect(test.pendingDecision!.optionIds).toContain("trish-clue:0:1");
  for (const mutate of [
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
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


it.each(["used-key", "peer-trish"] as const)("keeps the %s boundary", mode => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_13";
  content.investigators.trish_scarborough = baseGameInvestigators.find(i => i.id === "trish_scarborough")!;
  content.assets = baseGameAssets; state.players[0]!.assetIds = ["asset_45_automatic"];
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  if (mode === "peer-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (mode === "used-key") { state.privateState.silverKey!.discountUsedRound = state.turnNumber; content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"]; }
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (mode === "peer-trish") { expect(result.ok).toBe(false); return; }
  const choose = (s: typeof state) => good(executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const reaction = choose(choose(good(result)));
  expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
});
