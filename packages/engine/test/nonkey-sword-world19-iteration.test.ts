import { expect, it } from "vitest";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("gains two physical Clues before Lore with the Sword", () => {
 const fixture=keyWorldFixture(); const state=fixture.state, content=structuredClone(fixture.content); const key="artifact_the_silver_key", sword="artifact_sword_of_saint_jerome", card="encounter_other_world_19";
 state.players[0]!.artifactIds=[sword]; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword).concat(key); delete state.privateState.silverKey;
 state.privateState.deckOrderById["encounter:other_world"]=[card,...state.privateState.deckOrderById["encounter:other_world"]!.filter(id=>id!==card)];
 content.conditions=[{id:"condition_paranoia_01",kind:"paranoia",trait:"madness"}]; state.privateState.tokenPoolById["condition:paranoia"]=["condition_paranoia_01"];
 content.clues=[{id:"c1",locationId:"arkham"},{id:"c2",locationId:"arkham"}]; state.privateState.tokenPoolById.clues=["c1","c2"];
 const result=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}); if(!result.ok) throw new Error(result.error.code);
 expect(result.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2); expect(result.state.activeGateIds).toEqual(["gate"]); expect(result.state.pendingDecision).toBeDefined();
});

import { executeCommand, type GameState } from "../src/index.js";
function setup19() {
 const fixture=keyWorldFixture(); const state=fixture.state, content=structuredClone(fixture.content); const key="artifact_the_silver_key",sword="artifact_sword_of_saint_jerome",card="encounter_other_world_19";
 state.players[0]!.artifactIds=[sword]; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword).concat(key); delete state.privateState.silverKey;
 state.privateState.deckOrderById["encounter:other_world"]=[card,...state.privateState.deckOrderById["encounter:other_world"]!.filter(id=>id!==card)];
 content.conditions=[{id:"condition_paranoia_01",kind:"paranoia",trait:"madness"}]; state.privateState.tokenPoolById["condition:paranoia"]=["condition_paranoia_01"];
 content.clues=[{id:"c1",locationId:"arkham"},{id:"c2",locationId:"arkham"}]; state.privateState.tokenPoolById.clues=["c1","c2"];
 return {state,content};
}
function decide19(state:GameState,content:ReturnType<typeof setup19>["content"],options:string[],die:number) {
 return executeCommand(state,"host",{type:"RESOLVE_DECISION",decisionId:state.pendingDecision!.id,selectedOptionIds:options},content,{...spellContext,rollDie:()=>die});
}
it.each([6,1])("resolves Lore %i and conserves the Gate and Clues",die=>{
 const {state,content}=setup19(); let calls=0; const influence=content.investigators.mark_harrigan!.skills.influence; const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>calls++ < influence ? 6 : die}); if(!start.ok) throw new Error(start.error.code + ": " + start.error.message);
 const done=decide19(JSON.parse(JSON.stringify(start.state)),content,[],die); if(!done.ok) throw new Error(done.error.code);
 expect(done.state.players[0]!.clues).toBe(2); expect(done.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["c1","c2"]);
 expect(done.state.activeGateIds).toEqual(die===6?[]:["gate"]); expect(done.state.privateState.deckOrderById.gates!.filter(id=>id==="gate")).toHaveLength(die===6?1:0);
 expect(done.state.otherWorldDiscardIds.filter(id=>id==="encounter_other_world_19")).toHaveLength(1); expect(done.state.players[0]!.sanity).toBe(die===6?7:6);
});
it("spends a physical gained Clue for a Lore reroll",()=>{
 const {state,content}=setup19(); let calls=0; const influence=content.investigators.mark_harrigan!.skills.influence; const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>calls++ < influence ? 6 : 1}); if(!start.ok) throw new Error(start.error.code + ": " + start.error.message);
 const reroll=decide19(start.state,content,["die-0"],6); if(!reroll.ok) throw new Error(reroll.error.code);
 expect(reroll.state.players[0]!.clues).toBe(1); expect(reroll.state.privateState.tokenPoolById.clue_discard).toHaveLength(1);
 const done=decide19(reroll.state,content,[],6); if(!done.ok) throw new Error(done.error.code); expect(done.state.activeGateIds).toEqual([]);
});
it.each(["seal","gate","queue","sword","tree","clue"])("rejects altered %s without mutation or randomness",field=>{
 const {state,content}=setup19(); const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}); if(!start.ok) throw new Error(start.error.code + ": " + start.error.message);
 const bad=structuredClone(start.state),rules=structuredClone(content);
 if(field==="seal") {delete bad.privateState.trishWorldEncounter; delete bad.pendingLocationEncounter!.swordWorldCheckpointRequired;}
 if(field==="gate") bad.activeGateIds=[];
 if(field==="queue") bad.pendingLocationEncounter!.queue.push({kind:"effects",effects:[{kind:"health",amount:1}]});
 if(field==="sword") bad.players[0]!.artifactIds=[];
 if(field==="tree") rules.otherWorldEncounters!.find(c=>c.id==="encounter_other_world_19")!.sections.initial={kind:"effects",effects:[]};
 if(field==="clue") bad.privateState.tokenPoolById["held_clues:host"]=[];
 const before=structuredClone(bad); let calls=0;
 const result=executeCommand(bad,"host",{type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:[]},rules,{...spellContext,rollDie:()=>{calls++;return 6;},shuffle:<T>(items:T[])=>{calls++;return items;}});
 expect(result.ok).toBe(false); expect(bad).toEqual(before); expect(calls).toBe(0);
});
it.each(["norman","trish","peer artifact","duplicate sword","tree","clue"])("rejects unsupported %s before drawing",field=>{
 const {state,content}=setup19(); const sword="artifact_sword_of_saint_jerome";
 if(field==="norman") state.players[0]!.investigatorId="norman_withers";
 if(field==="trish") {state.players[1]!.investigatorId="trish_scarborough"; state.players[1]!.locationId=state.players[0]!.locationId;}
 if(field==="peer artifact") {state.players[1]!.locationId=state.players[0]!.locationId; state.players[1]!.artifactIds=["artifact_the_silver_key"]; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!=="artifact_the_silver_key");}
 if(field==="duplicate sword") state.privateState.deckOrderById.artifacts!.push(sword);
 if(field==="tree") content.otherWorldEncounters!.find(c=>c.id==="encounter_other_world_19")!.sections.initial={kind:"effects",effects:[]};
 if(field==="clue") state.players[0]!.clues=1;
 const before=structuredClone(state);let calls=0;
 const result=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>{calls++;return 6;},shuffle:<T>(items:T[])=>{calls++;return items;}});
 expect(result.ok).toBe(false);expect(state).toEqual(before);expect(calls).toBe(0);
});
it.each(["accept","skip"])("resolves failed Influence choice %s",option=>{
 const {state,content}=setup19(); const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}); if(!start.ok) throw new Error(start.error.code + ": " + start.error.message);
 const done=decide19(start.state,content,[option],1); if(!done.ok) throw new Error(done.error.code);
 expect(done.state.players[0]!.conditionIds ?? []).toEqual(option==="accept"?[]:["condition_paranoia_01"]); expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toContain("encounter_other_world_19");
 expect(done.state.players[0]!.sanity).toBe(option==="accept"?7:6); expect(done.state.players[0]!.delayed === true).toBe(option==="accept");
});
