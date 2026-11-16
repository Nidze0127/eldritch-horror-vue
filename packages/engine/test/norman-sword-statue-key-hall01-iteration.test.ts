import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult, type GameState } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
const card = "encounter_other_world_01", statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome";
function fixture() {
 const f = keyWorldFixture(); f.state.players[0]!.investigatorId = "norman_withers";
 f.content.investigators = {...f.content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")!};
 holdSpell(f.state, "spell_feed_the_mind_01"); f.state.players[0]!.artifactIds!.push(statue, sword);
 f.state.privateState.deckOrderById.artifacts = f.state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
 const deck = f.state.privateState.deckOrderById["encounter:other_world"]!;
 f.state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)]; return f;
}
function good(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code); return r.state; }
function choose(s: GameState, c: ReturnType<typeof fixture>["content"], options: string[], die = 1) {
 return executeCommand(structuredClone(s), "host", {type:"RESOLVE_DECISION", decisionId:s.pendingDecision!.id, selectedOptionIds:options}, c, {...spellContext, rollDie:()=>die});
}
it("allows Norman to prevent failed Lore Sanity loss after closing the Gate", () => {
 const {state, content} = fixture();
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie:()=>6}));
 const lore = good(choose(start, content, [], 1)); expect(lore.activeGateIds).toEqual([]);
 const reaction = good(choose(lore, content, []));
 const done = good(choose(reaction, content, [`${statue}:silver-key`]));
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
 expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
 expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each(["norman", "silver-key", "physical", "skip"])("resolves failed Observation Statue reaction with %s", mode => {
 const {state, content} = fixture();
 if (mode === "physical") { content.clues=[{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"]; }
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}));
 const offer=good(choose(start,content,[])); const reaction=good(choose(offer,content,["skip"]));
 const option=mode==="skip" ? "skip" : mode==="physical" ? statue : `${statue}:${mode}`;
 const done=good(choose(reaction,content,[option]));
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-(mode==="norman"?1:mode==="skip"?3:0));
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
 if(mode==="physical") expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
 if(mode==="norman") expect(done.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
});
it.each(["norman", "silver-key"])("preserves the other payment after %s reroll", mode => {
 const {state,content}=fixture(); const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}));
 const rerolled=good(choose(start,content,[mode==="norman"?"norman-sanity:0":"silver-key-discount:0"]));
 const offer=good(choose(rerolled,content,[])); const reaction=good(choose(offer,content,["skip"]));
 expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:${mode}`);
 const other=mode==="norman"?"silver-key":"norman"; expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:${other}`);
 const done=good(choose(reaction,content,[`${statue}:${other}`])); expect(done.otherWorldDiscardIds).toEqual([card]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-1);
});
it.each(["seal", "gate", "statue", "sword", "ledger", "queue"])("rejects corrupted %s before reaction", field => {
 const {state,content}=fixture(); const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}));
 const lore=good(choose(start,content,[],1)); const reaction=good(choose(lore,content,[]));
 if(field==="seal") delete reaction.privateState.silverKeyEncounter;
 if(field==="gate") reaction.activeGateIds=["gate"];
 if(field==="statue" || field==="sword") reaction.players[0]!.artifactIds= reaction.players[0]!.artifactIds!.filter(id=>id !== (field==="statue"?statue:sword));
 if(field==="ledger") reaction.privateState.investigatorAbilityUsage={normanClueSubstitutions:[{playerId:"host",round:99}]} as typeof reaction.privateState.investigatorAbilityUsage;
 if(field==="queue") reaction.pendingLocationEncounter!.queue=[];
 const before=structuredClone(reaction); expect(choose(reaction,content,[`${statue}:silver-key`]).ok).toBe(false); expect(reaction).toEqual(before);
});
it.each(["option-0","option-1"])("grants physical reward %s after Gate closure", option => {
 const {state,content}=fixture(); content.clues=[{id:"clue-0",locationId:"arkham"}]; state.privateState.tokenPoolById.clues=["clue-0"];
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}));
 const lore=good(choose(start,content,[],6)); const reward=good(choose(lore,content,[],6)); const done=good(choose(reward,content,[option]));
 if(option==="option-0") expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 else expect(done.privateState.spells!.heldByPlayer.host).toContain(state.privateState.spells!.deck.at(-1));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each(["accept-norman", "accept-silver-key", "accept"])("pays the printed Clue cost with %s", option => {
 const {state,content}=fixture(); if(option==="accept") {content.clues=[{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"];}
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1})); const offer=good(choose(start,content,[])); const done=good(choose(offer,content,[option]));
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-(option==="accept-norman"?1:0)); expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.activeGateIds).toEqual(["gate"]);
 if(option==="accept") expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
 if(option==="accept-silver-key") expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
});
it("supports Norman and Statue without Sword",()=>{
 const {state,content}=fixture(); state.players[0]!.artifactIds=state.players[0]!.artifactIds!.filter(id=>id!==sword); state.privateState.deckOrderById.artifacts!.push(sword);
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1})); const offer=good(choose(start,content,[])); const reaction=good(choose(offer,content,["skip"]));
 const done=good(choose(reaction,content,[`${statue}:norman`])); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-1); expect(done.otherWorldDiscardIds).toEqual([card]);
});
