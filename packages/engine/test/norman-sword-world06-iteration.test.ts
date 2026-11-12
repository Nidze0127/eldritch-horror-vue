import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("lets Norman use Sanity with Sword and Key before closing the Gate and gaining a Spell", () => {
 const {state, content} = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers";
 content.investigators = {...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")!}; holdSpell(state, "spell_feed_the_mind_01");
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 1}); if (!start.ok) throw new Error(start.error.code);
 const choose = (s: typeof state, ids: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", {type:"RESOLVE_DECISION", decisionId:s.pendingDecision!.id, selectedOptionIds:ids}, content, {...spellContext, rollDie: () => 6});
 const used = choose(start.state, ["norman-sanity:0"]); if (!used.ok) throw new Error(used.error.code); expect(used.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
 const offer = choose(used.state, []); if (!offer.ok) throw new Error(offer.error.code); expect(offer.state.activeGateIds).toEqual([]); expect(offer.state.privateState.deckOrderById.gates).toContain("gate");
 const done = choose(offer.state, ["accept"]); if (!done.ok) throw new Error(done.error.code); expect(done.state.players[0]!.delayed).toBe(true); expect(done.state.privateState.spells!.heldByPlayer.host).toHaveLength(2); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

function setup(statue = true) {
 const f = keyWorldFixture(), {state, content} = f;
 state.players[0]!.investigatorId = "norman_withers"; content.investigators = {...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")!}; holdSpell(state, "spell_feed_the_mind_01");
 const ids = ["artifact_sword_of_saint_jerome", ...(statue ? ["artifact_grotesque_statue"] : [])]; state.players[0]!.artifactIds!.push(...ids); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => !ids.includes(id));
 const card = "encounter_other_world_06"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)]; return f;
}
it.each([true, false])("handles failed tests with Statue=%s", statue => {
 const {state, content} = setup(statue); const ctx = {...spellContext, rollDie: () => 1}; const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
 const choose = (s: typeof state, ids: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", {type:"RESOLVE_DECISION", decisionId:s.pendingDecision!.id, selectedOptionIds:ids}, content, ctx);
 const will = choose(start.state, []); if (!will.ok) throw new Error(will.error.code); expect(will.state.activeTest!.skill).toBe("will"); const outcome = choose(will.state, []); if (!outcome.ok) throw new Error(outcome.error.code);
 const done = statue ? choose(outcome.state, ["artifact_grotesque_statue:silver-key"]) : outcome; if (!done.ok) throw new Error(done.error.code);
 expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - (statue ? 0 : 3)); expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual(["encounter_other_world_06"]);
});
it.each(["die-0", "silver-key-discount:0"])("pays %s and rejects corrupted continuation", option => {
 const {state, content} = setup(); content.clues = [{id:"clue-0", locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 1}); if (!start.ok) throw new Error(start.error.code);
 const command = {type:"RESOLVE_DECISION" as const, decisionId:start.state.pendingDecision!.id, selectedOptionIds:[option]};
 for (const field of ["checkpoint", "sword", "gate"]) { const bad = structuredClone(start.state); if (field === "checkpoint") delete bad.privateState.silverKeyEncounter; if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_sword_of_saint_jerome"); if (field === "gate") bad.activeGateIds = []; const before = structuredClone(bad); expect(executeCommand(bad, "host", command, content, spellContext).ok).toBe(false); expect(bad).toEqual(before); }
 const paid = executeCommand(start.state, "host", command, content, {...spellContext, rollDie: () => 6}); if (!paid.ok) throw new Error(paid.error.code);
 expect(paid.state.players[0]!.clues).toBe(option === "die-0" ? 0 : 1); expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(option === "die-0" ? undefined : 1); if (option === "die-0") expect(paid.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
});
it("pays Norman Sanity to prevent the three Sanity loss with Statue", () => {
 const {state, content} = setup(); const ctx = {...spellContext, rollDie: () => 1}; const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
 const choose = (s: typeof state, ids: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", {type:"RESOLVE_DECISION", decisionId:s.pendingDecision!.id, selectedOptionIds:ids}, content, ctx);
 const will = choose(start.state, []); if (!will.ok) throw new Error(will.error.code); const reaction = choose(will.state, []); if (!reaction.ok) throw new Error(reaction.error.code);
 expect(reaction.state.pendingDecision!.optionIds).toContain("artifact_grotesque_statue:norman"); const done = choose(reaction.state, ["artifact_grotesque_statue:norman"]); if (!done.ok) throw new Error(done.error.code);
 expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1); expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual(["encounter_other_world_06"]);
});
