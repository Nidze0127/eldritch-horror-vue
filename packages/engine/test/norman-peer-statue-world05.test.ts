import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it.each([["allow", true], ["decline", true], ["allow", false], ["decline", false]] as const)("spends Norman Sanity after peer %s with Statue %s", (answer, hasStatue) => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.influence = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 const statue = "artifact_grotesque_statue"; if (hasStatue) { state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.assets = baseGameAssets; state.players[1]!.assetIds = ["asset_45_automatic"]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail)); const consent = good(choose(start, "host", ["trish-norman:0:1"]));
 expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(consent.players[0]!.clues).toBe(state.players[0]!.clues); expect(consent.activeTest!.dice).toEqual(start.activeTest!.dice);
 const approved = good(choose(consent, "guest", [answer])); expect(approved.players[0]!.sanity).toBe(state.players[0]!.sanity);
 const option = answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0";
 for (const mutate of [
  (s: typeof state) => { s.activeGateIds = []; },
  (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
  ...(hasStatue ? [(s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== statue); }] : []),
  (s: typeof state) => { s.players[0]!.artifactIds!.push(statue); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
 ]) {
  const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); let rolls = 0;
  expect(choose(changed, "host", [option], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(changed).toEqual(before);
 }
 const rolled = good(choose(approved, "host", [option], pass));
 expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.silverKey!.discountUsedRound).toBeUndefined();
 const second = good(choose(rolled, "host", [], pass)); const done = good(choose(second, "host", ["skip"], pass));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
