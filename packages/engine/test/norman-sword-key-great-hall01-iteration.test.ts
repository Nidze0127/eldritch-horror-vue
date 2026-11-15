import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("lets Norman spend Sanity to reroll before closing the Gate", () => {
 const {state,content}=keyWorldFixture(); state.players[0]!.investigatorId="norman_withers";
 content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!}; holdSpell(state,"spell_feed_the_mind_01");
 const sword="artifact_sword_of_saint_jerome", card="encounter_other_world_01"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword); state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}); expect(start.ok).toBe(true); if(!start.ok)return;
 const reroll=executeCommand(start.state,"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:["norman-sanity:0"]},content,{...spellContext,rollDie:()=>6}); expect(reroll.ok).toBe(true); if(!reroll.ok)return;
 expect(reroll.state.players[0]!.sanity).toBe(state.players[0]!.sanity-1);
 const lore=executeCommand(reroll.state,"host",{type:"RESOLVE_DECISION",decisionId:reroll.state.pendingDecision!.id,selectedOptionIds:[]},content,{...spellContext,rollDie:()=>6}); expect(lore.ok).toBe(true); if(lore.ok)expect(lore.state.activeGateIds).toEqual([]);
});

function setup() {
 const {state,content}=keyWorldFixture(); state.players[0]!.investigatorId="norman_withers";
 content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!}; holdSpell(state,"spell_feed_the_mind_01");
 const sword="artifact_sword_of_saint_jerome",card="encounter_other_world_01"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword); state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 return {state,content};
}
function good(r: ReturnType<typeof executeCommand>) { if(!r.ok) throw new Error(r.error.code); return r.state; }
function choose(s: ReturnType<typeof setup>["state"], content: ReturnType<typeof setup>["content"], ids: string[], die=1) {return executeCommand(structuredClone(s),"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,{...spellContext,rollDie:()=>die});}
it.each(["accept-norman","accept-silver-key","accept","skip"])("resolves failed Observation payment %s", option=>{
 const {state,content}=setup(); if(option==="accept") { content.clues=[{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"]; }
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1})); const offer=good(choose(start,content,[]));
 const done=good(choose(offer,content,[option])); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-(option==="skip"?3:option==="accept-norman"?1:0));
 expect(done.privateState.silverKey!.discountUsedRound).toBe(option==="accept-silver-key"?1:undefined); if(option==="accept") expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_01"]);
});
it("uses Norman once per round and keeps the Key discount available for payment",()=>{
 const {state,content}=setup(); const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}));
 const rerolled=good(choose(start,content,["norman-sanity:0"])); const offer=good(choose(rerolled,content,[]));
 expect(offer.pendingDecision!.optionIds).not.toContain("accept-norman"); expect(offer.pendingDecision!.optionIds).toContain("accept-silver-key");
 const done=good(choose(offer,content,["accept-silver-key"])); expect(done.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1); expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
});
it.each(["option-0","option-1"])("awards %s after Gate closure",option=>{
 const {state,content}=setup(); content.clues=[{id:"clue-0",locationId:"arkham"}]; state.privateState.tokenPoolById.clues=["clue-0"];
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6})); const lore=good(choose(start,content,[],6)); expect(lore.activeGateIds).toEqual([]); expect(lore.privateState.deckOrderById.gates).toContain("gate");
 const reward=good(choose(lore,content,[],6)); const done=good(choose(reward,content,[option]));
 if(option==="option-0") expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]); else expect(done.privateState.spells!.heldByPlayer.host).toContain(state.privateState.spells!.deck.at(-1));
 expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_01"]);
});
it("loses Sanity on failed Lore after closure",()=>{
 const {state,content}=setup(); const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6})); const lore=good(choose(start,content,[],1)); const done=good(choose(lore,content,[],1)); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-2); expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_01"]);
});
it.each(["seal","gate","sword","ledger"])("rejects corrupted %s after closure",field=>{
 const {state,content}=setup(); const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6})); const lore=good(choose(start,content,[],1));
 if(field==="seal") delete lore.privateState.silverKeyEncounter; if(field==="gate") lore.activeGateIds=["gate"]; if(field==="sword") lore.players[0]!.artifactIds=lore.players[0]!.artifactIds!.filter(id=>id!=="artifact_sword_of_saint_jerome"); if(field==="ledger") lore.privateState.investigatorAbilityUsage={normanClueSubstitutions:[{playerId:"host",round:99}]} as typeof lore.privateState.investigatorAbilityUsage;
 const before=structuredClone(lore); expect(choose(lore,content,["norman-sanity:0"]).ok).toBe(false); expect(lore).toEqual(before);
});

it("does not offer Norman again on Lore after Observation substitution",()=>{
 const {state,content}=setup(); const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1})); const rerolled=good(choose(start,content,["norman-sanity:0"],6)); const lore=good(choose(rerolled,content,[],1)); expect(lore.activeTest!.skill).toBe("lore"); expect(lore.pendingDecision!.optionIds).not.toContain("norman-sanity:0"); expect(lore.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
});
