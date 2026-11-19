import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
it("applies self Gate Box with peer Trish to both Dreamlands tests for a Sword and Silver Key owner", () => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome", box="artifact_gate_box", statue = "artifact_grotesque_statue", card="encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(box); state.players[0]!.artifactIds!.push(statue); state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 content.clues=[{id:"clue-0",locationId:"arkham"}]; state.privateState.tokenPoolById.clues=["clue-0"];
 const ctx={...spellContext,rollDie:()=>6}; const first=resolveOtherWorldEncounter(state,"host","gate",content,ctx); if(!first.ok) throw new Error(first.error.code);
 expect(first.state.activeTest!.dicePool).toBe(Math.max(1,content.investigators.mark_harrigan!.skills.will));
 const second=executeCommand(first.state,"host",{type:"RESOLVE_DECISION",decisionId:first.state.pendingDecision!.id,selectedOptionIds:[]},content,ctx); if(!second.ok) throw new Error(second.error.code);
 expect(second.state.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.strength+1);
 const done=executeCommand(second.state,"host",{type:"RESOLVE_DECISION",decisionId:second.state.pendingDecision!.id,selectedOptionIds:[]},content,ctx); if(!done.ok) throw new Error(done.error.code);
 expect(done.state.activeGateIds).toEqual([]); expect(done.state.privateState.deckOrderById.gates).toContain("gate"); expect(done.state.otherWorldDiscardIds).toEqual([card]); expect(done.state.players[0]!.clues).toBe(1); expect(done.state.players[1]!.clues).toBe(0);
});

it.each(["box", "moved", "transferred", "checkpoint", "gate", "queue"])("rejects altered %s on restored decision", field => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome",box="artifact_gate_box",statue="artifact_grotesque_statue",card="encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(box); state.players[0]!.artifactIds!.push(statue); state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)]; content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 const ctx={...spellContext,rollDie:()=>1}; const start=resolveOtherWorldEncounter(state,"host","gate",content,ctx); if(!start.ok) throw new Error(start.error.code);
 const changed=structuredClone(start.state);
 if(field==="box") changed.players[0]!.artifactIds=changed.players[0]!.artifactIds!.filter(id=>id!==box);
 if(field==="moved") changed.players[1]!.locationId="tokyo";
 if(field==="transferred") { changed.players[0]!.artifactIds=changed.players[0]!.artifactIds!.filter(id=>id!==box); changed.players[1]!.artifactIds=[box]; }
 if(field==="checkpoint") delete changed.privateState.silverKeyEncounter;
 if(field==="gate") changed.activeGateIds=[];
 if(field==="queue") changed.pendingLocationEncounter!.queue.push({kind:"effects",effects:[{kind:"health",amount:1}]});
 const before=structuredClone(changed); let rolls=0;
 expect(executeCommand(changed,"host",{type:"RESOLVE_DECISION",decisionId:changed.pendingDecision!.id,selectedOptionIds:["silver-key-reroll:0"]},content,{...ctx,rollDie:()=>{rolls++;return 6;}}).ok).toBe(false);
 expect(rolls).toBe(0); expect(changed).toEqual(before);
});

it.each(["die-0", "silver-key-discount:0", "silver-key-reroll:0"])("keeps self Gate Box with peer Trish dice pool when using %s", option => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome",box="artifact_gate_box",statue="artifact_grotesque_statue",card="encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(box); state.players[0]!.artifactIds!.push(statue); state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)]; content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 content.clues=[{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"];
 const ctx={...spellContext,rollDie:()=>1}; const start=resolveOtherWorldEncounter(state,"host","gate",content,ctx); if(!start.ok) throw new Error(start.error.code);
 const next=executeCommand(JSON.parse(JSON.stringify(start.state)),"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:[option]},content,{...ctx,rollDie:()=>6}); if(!next.ok) throw new Error(JSON.stringify(next.error));
 expect(next.state.activeTest!.dice[0]).toBe(6); expect(next.state.activeTest!.dicePool).toBe(start.state.activeTest!.dicePool); expect(next.state.players[0]!.clues).toBe(option==="die-0" ? 0 : 1);
 if(option==="die-0") expect(next.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
});

it.each([[1,1],[6,1]] as const)("keeps Gate open on failed Dreamlands test %i/%i", (will,strength) => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome",box="artifact_gate_box",statue="artifact_grotesque_statue",card="encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(box); state.players[0]!.artifactIds!.push(statue); state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)]; content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>will}); if(!start.ok) throw new Error(start.error.code);
 let result=executeCommand(start.state,"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:[]},content,{...spellContext,rollDie:()=>strength}); if(!result.ok) throw new Error(result.error.code);
 while(result.state.pendingDecision) {const s=result.state; result=executeCommand(s,"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:s.pendingDecision!.optionIds.includes("accept")?["accept"]:[]},content,spellContext); if(!result.ok) throw new Error(result.error.code);}
 expect(result.state.activeGateIds).toEqual(["gate"]); expect(result.state.otherWorldDiscardIds).toEqual([card]); expect(result.state.players[0]!.delayed).toBe(true); expect((result.state.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(will===1); expect(result.state.players[0]!.health).toBe(state.players[0]!.health-(will===6?2:0));
});

it("refreshes the free Key reroll for Strength after Will", () => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome",box="artifact_gate_box",statue="artifact_grotesque_statue",card="encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(box); state.players[0]!.artifactIds!.push(statue); state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)]; content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 const fail={...spellContext,rollDie:()=>1}, pass={...spellContext,rollDie:()=>6}; const start=resolveOtherWorldEncounter(state,"host","gate",content,fail); if(!start.ok) throw new Error(start.error.code);
 const reroll=executeCommand(start.state,"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:["silver-key-reroll:0"]},content,pass); if(!reroll.ok) throw new Error(reroll.error.code);
 expect(reroll.state.activeTest!.dice[0]).toBe(6); expect(reroll.state.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0"); expect(reroll.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
 const strength=executeCommand(reroll.state,"host",{type:"RESOLVE_DECISION",decisionId:reroll.state.pendingDecision!.id,selectedOptionIds:[]},content,fail); if(!strength.ok) throw new Error(strength.error.code);
 expect(strength.state.activeTest!.skill).toBe("strength"); expect(strength.state.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
});


it("rejects a transferred Gate Box during Strength without rolling", () => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome",box="artifact_gate_box",statue="artifact_grotesque_statue",card="encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(box); state.players[0]!.artifactIds!.push(statue); state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)]; content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 const ctx={...spellContext,rollDie:()=>6}; const first=resolveOtherWorldEncounter(state,"host","gate",content,ctx); if(!first.ok) throw new Error(first.error.code);
 const second=executeCommand(first.state,"host",{type:"RESOLVE_DECISION",decisionId:first.state.pendingDecision!.id,selectedOptionIds:[]},content,ctx); if(!second.ok) throw new Error(second.error.code);
 expect(second.state.activeTest!.skill).toBe("strength"); const changed=structuredClone(second.state); changed.players[0]!.artifactIds=changed.players[0]!.artifactIds!.filter(id=>id!==box); changed.players[1]!.artifactIds=[box]; const before=structuredClone(changed); let rolls=0;
 expect(executeCommand(changed,"host",{type:"RESOLVE_DECISION",decisionId:changed.pendingDecision!.id,selectedOptionIds:["silver-key-reroll:0"]},content,{...ctx,rollDie:()=>{rolls++;return 6;}}).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before);
});

it("rejects a transferred Statue during Strength without rolling", () => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome",box="artifact_gate_box",statue="artifact_grotesque_statue",card="encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(box); state.players[0]!.artifactIds!.push(statue); state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)]; content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 const ctx={...spellContext,rollDie:()=>6}; const first=resolveOtherWorldEncounter(state,"host","gate",content,ctx); if(!first.ok) throw new Error(first.error.code);
 const second=executeCommand(first.state,"host",{type:"RESOLVE_DECISION",decisionId:first.state.pendingDecision!.id,selectedOptionIds:[]},content,ctx); if(!second.ok) throw new Error(second.error.code);
 expect(second.state.activeTest!.skill).toBe("strength"); const changed=structuredClone(second.state); changed.players[0]!.artifactIds=changed.players[0]!.artifactIds!.filter(id=>id!==statue); changed.players[1]!.artifactIds=[statue]; const before=structuredClone(changed); let rolls=0;
 expect(executeCommand(changed,"host",{type:"RESOLVE_DECISION",decisionId:changed.pendingDecision!.id,selectedOptionIds:["silver-key-reroll:0"]},content,{...ctx,rollDie:()=>{rolls++;return 6;}}).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before);
});

it("does not grant a Clue when the physical supply is empty", () => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome", box="artifact_gate_box", statue = "artifact_grotesque_statue", card="encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(box); state.players[0]!.artifactIds!.push(statue); state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 content.clues=[{id:"clue-held",locationId:"arkham"}]; state.privateState.tokenPoolById.clues=[]; state.players[1]!.clues=1; state.privateState.tokenPoolById["held_clues:guest"]=["clue-held"];
 const ctx={...spellContext,rollDie:()=>6}; const first=resolveOtherWorldEncounter(state,"host","gate",content,ctx); if(!first.ok) throw new Error(first.error.code);
 expect(first.state.activeTest!.dicePool).toBe(Math.max(1,content.investigators.mark_harrigan!.skills.will));
 const second=executeCommand(first.state,"host",{type:"RESOLVE_DECISION",decisionId:first.state.pendingDecision!.id,selectedOptionIds:[]},content,ctx); if(!second.ok) throw new Error(second.error.code);
 expect(second.state.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.strength+1);
 const done=executeCommand(second.state,"host",{type:"RESOLVE_DECISION",decisionId:second.state.pendingDecision!.id,selectedOptionIds:[]},content,ctx); if(!done.ok) throw new Error(done.error.code);
 expect(done.state.activeGateIds).toEqual([]); expect(done.state.privateState.deckOrderById.gates).toContain("gate"); expect(done.state.otherWorldDiscardIds).toEqual([card]); expect(done.state.players[0]!.clues).toBe(0); expect(done.state.players[1]!.clues).toBe(1); expect(done.state.privateState.tokenPoolById["held_clues:guest"]).toEqual(["clue-held"]);
});
