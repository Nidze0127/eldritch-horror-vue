import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameInvestigators } from "../../content/src/index.js";
import { spellContext } from "./spell-fixtures.js";

it("requires peer Trish consent before spending the Key discount, then prevents the loss with Norman Sanity", () => {
 const {state, content} = keyWorldFixture(); state.players[0]!.investigatorId="norman_withers"; content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!};
 const statue = "artifact_grotesque_statue", card = "encounter_other_world_01";
 state.players[0]!.artifactIds!.push(statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = {...spellContext, rollDie:()=>1};
 const good = (r:ReturnType<typeof executeCommand>) => {if(!r.ok) throw new Error(r.error.code); return r.state;};
 const choose = (s:typeof state, player:string, ids:string[]) => good(executeCommand(structuredClone(s),player,{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,ctx));
 const start = good(resolveOtherWorldEncounter(state,"host","gate",content,ctx));
 const consent = choose(start,"host",["trish-key:0:1"]);
 expect(consent.pendingDecision!.playerId).toBe("guest"); expect(consent.privateState.silverKey!.discountUsedRound).not.toBe(1);
 const approved = choose(consent,"guest",["allow"]);
 const rolled = choose(approved,"host",["trish-key:0:1"]); expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1);
 const cost = choose(rolled,"host",[]); const reaction = choose(cost,"host",["skip"]);
 expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:norman`);
 const done = choose(reaction,"host",[`${statue}:norman`]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-1); expect(done.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});



it.each(["allow", "decline"])("binds Norman payment to peer consent (%s), then protects failed Observation", answer => {
 const {state,content}=keyWorldFixture(); const statue="artifact_grotesque_statue", card="encounter_other_world_01";
 state.players[0]!.investigatorId="norman_withers"; state.players[0]!.artifactIds!.push(statue);
 content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!};
 state.players[0]!.skillImprovements.observation=2;
 state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 state.players[1]!.investigatorId="trish_scarborough"; state.players[1]!.locationId=state.players[0]!.locationId;
 let die=1; const ctx={...spellContext,rollDie:()=>die}; const good=(r:ReturnType<typeof executeCommand>)=>{if(!r.ok)throw new Error(r.error.code);return r.state;};
 const choose=(s:typeof state,actor:string,ids:string[])=>good(executeCommand(structuredClone(s),actor,{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,ctx));
 const first=good(resolveOtherWorldEncounter(state,"host","gate",content,ctx)); const consent=choose(first,"host",["trish-norman:0:1"]);
 expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity);
 expect(executeCommand(consent,"host",{type:"RESOLVE_DECISION",decisionId:consent.pendingDecision!.id,selectedOptionIds:[answer]},content,ctx)).toMatchObject({ok:false,error:{code:"NOT_DECISION_OWNER"}});
 for(const field of ["checkpoint","peer","gate","statue","ledger"]){const bad=structuredClone(consent); if(field==="checkpoint") delete bad.privateState.silverKeyEncounter; if(field==="peer") bad.players[1]!.locationId="rome"; if(field==="gate") bad.activeGateIds=[]; if(field==="statue") bad.players[0]!.artifactIds!.push(statue); if(field==="ledger") bad.privateState.investigatorAbilityUsage={normanClueSubstitutions:[{playerId:"host",round:99}]} as typeof bad.privateState.investigatorAbilityUsage; const before=structuredClone(bad); expect(executeCommand(bad,"guest",{type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:[answer]},content,ctx).ok,field).toBe(false); expect(bad).toEqual(before);}
 const approved=choose(consent,"guest",[answer]); expect(approved.players[0]!.sanity).toBe(state.players[0]!.sanity);
 die=2; const rolled=choose(approved,"host",[answer==="allow"?"trish-norman:0:1":"norman-sanity:0"]); expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity-1); expect(rolled.activeTest!.dice.filter(value=>value===2)).toHaveLength(answer==="allow"?2:1);
 const cost=choose(rolled,"host",[]); const reaction=choose(cost,"host",["skip"]); expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`); expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:norman`);
 const done=choose(reaction,"host",[`${statue}:silver-key`]); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-1); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
 expect(executeCommand(done,"host",{type:"RESOLVE_DECISION",decisionId:reaction.pendingDecision!.id,selectedOptionIds:[`${statue}:silver-key`]},content,ctx).ok).toBe(false);
});

it("closes the Gate before Lore and prevents its Sanity loss with a physical Clue after Norman rerolls", () => {
 const {state,content}=keyWorldFixture(); const statue="artifact_grotesque_statue", sword="artifact_sword_of_saint_jerome", card="encounter_other_world_01";
 state.players[0]!.investigatorId="norman_withers"; state.players[0]!.artifactIds!.push(statue,sword); state.players[0]!.skillImprovements.observation=2;
 content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!};
 state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==statue && id!==sword); state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 state.players[1]!.investigatorId="trish_scarborough"; state.players[1]!.locationId=state.players[0]!.locationId;
 content.clues=[{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"];
 const good=(r:ReturnType<typeof executeCommand>)=>{if(!r.ok)throw new Error(r.error.code);return r.state;}; const ctx=(die:number)=>({...spellContext,rollDie:()=>die});
 const choose=(s:typeof state,actor:string,ids:string[],die=1)=>good(executeCommand(structuredClone(s),actor,{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,ctx(die)));
 const first=good(resolveOtherWorldEncounter(state,"host","gate",content,ctx(6))); const consent=choose(first,"host",["trish-norman:0:1"]); const approved=choose(consent,"guest",["allow"]); const rolled=choose(approved,"host",["trish-norman:0:1"],6);
 expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity-1); const lore=choose(rolled,"host",[],1); expect(lore.activeGateIds).toEqual([]); expect(lore.privateState.deckOrderById.gates).toContain("gate");
 const reaction=choose(lore,"host",[]); expect(reaction.pendingDecision!.optionIds).toContain(statue); expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:norman`);
 const done=choose(reaction,"host",[statue]); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-1); expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
