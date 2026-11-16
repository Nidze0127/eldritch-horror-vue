import { baseGameAssets } from "../../content/src/assets.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("lets Trish with Statue spend a physical Clue to reroll two dice in Great Hall 01", () => {
 const {state, content} = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_01";
 state.players[0]!.investigatorId = "trish_scarborough"; content.investigators!.trish_scarborough = {...content.investigators!.trish_scarborough!, skills: {...content.investigators!.trish_scarborough!.skills, observation: 4, lore: 1}};
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.clues = [{id:"clue-0", locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie:()=>1});
 expect(start.ok).toBe(true); if (!start.ok) return;
 const rolled = executeCommand(start.state, "host", {type:"RESOLVE_DECISION", decisionId:start.state.pendingDecision!.id, selectedOptionIds:["trish-clue:0:1"]}, content, {...spellContext, rollDie:()=>2});
 if (!rolled.ok) throw new Error(rolled.error.code + ": " + rolled.error.message);
 expect(rolled.state.activeTest!.dice.filter(die => die === 2)).toHaveLength(2);
 expect(rolled.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const offer=executeCommand(rolled.state,"host",{type:"RESOLVE_DECISION",decisionId:rolled.state.pendingDecision!.id,selectedOptionIds:[]},content,{...spellContext,rollDie:()=>1});
 if(!offer.ok) throw new Error(offer.error.code); expect(offer.state.pendingDecision!.optionIds).toContain("accept-silver-key");
 const reaction=executeCommand(offer.state,"host",{type:"RESOLVE_DECISION",decisionId:offer.state.pendingDecision!.id,selectedOptionIds:["skip"]},content,spellContext);
 if(!reaction.ok) throw new Error(reaction.error.code);
 const done=executeCommand(reaction.state,"host",{type:"RESOLVE_DECISION",decisionId:reaction.state.pendingDecision!.id,selectedOptionIds:["artifact_grotesque_statue:silver-key"]},content,spellContext);
 if(!done.ok) throw new Error(done.error.code); expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.state.privateState.silverKey!.discountUsedRound).toBe(1); expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["option-0", "option-1", "fail"])("preserves Gate and %s after Trish with Statue uses the Key discount", outcome => {
 const {state, content} = keyWorldFixture(); const sword="artifact_sword_of_saint_jerome", card="encounter_other_world_01";
 state.players[0]!.investigatorId="trish_scarborough";
 content.investigators!.trish_scarborough={...content.investigators!.trish_scarborough!,skills:{...content.investigators!.trish_scarborough!.skills,observation:4,lore:1}};
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword && id!=="artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 content.clues=[{id:"clue-0",locationId:"arkham"}]; state.privateState.tokenPoolById.clues=["clue-0"];
 const good=(r:ReturnType<typeof executeCommand>)=>{if(!r.ok) throw new Error(r.error.code); return r.state;};
 const choose=(s:typeof state, ids:string[], die=6)=>good(executeCommand(structuredClone(s),"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,{...spellContext,rollDie:()=>die}));
 const first=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}));
 const rerolled=choose(first,["trish-key:0:1"]); expect(rerolled.activeTest!.dice.filter(d=>d===6)).toHaveLength(2); expect(rerolled.privateState.silverKey!.discountUsedRound).toBe(1);
 const lore=choose(rerolled,[],outcome === "fail" ? 1 : 6); expect(lore.activeGateIds).toEqual([]); expect(lore.privateState.deckOrderById.gates).toContain("gate");
 expect(lore.activeTest!.dice).toHaveLength(1); expect(lore.pendingDecision!.optionIds).not.toContain("trish-key:0:1");
 for(const field of ["checkpoint","gate","queue","sword"]) {
  const bad=structuredClone(lore); if(field==="checkpoint") delete bad.privateState.silverKeyEncounter; if(field==="gate") bad.activeGateIds=["gate"]; if(field==="queue") bad.pendingLocationEncounter!.queue.push({kind:"effects",effects:[{kind:"health",amount:1}]}); if(field==="sword") bad.players[0]!.artifactIds=bad.players[0]!.artifactIds!.filter(id=>id!==sword && id!=="artifact_grotesque_statue");
  const before=structuredClone(bad); let rolls=0; const r=executeCommand(bad,"host",{type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:[]},content,{...spellContext,rollDie:()=>{rolls++;return 6;}}); expect(r.ok).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0);
 }
 const after=choose(lore,[],1);
 const done=outcome==="fail"?after:choose(after,[outcome]);
 if(outcome==="fail") expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-2);
 if(outcome==="option-0") expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 if(outcome==="option-1") expect(done.privateState.spells!.heldByPlayer.host).toContain(state.privateState.spells!.deck.at(-1));
 expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.activeGateIds).toEqual([]);
});

it.each(["accept", "skip"])("charges the printed Clue cost after Trish with Statue spends the discount: %s", option => {
 const {state, content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome", card="encounter_other_world_01";
 state.players[0]!.investigatorId="trish_scarborough"; state.players[0]!.sanity=5; state.players[0]!.maxSanity=5;
 content.investigators!.trish_scarborough={...content.investigators!.trish_scarborough!,skills:{...content.investigators!.trish_scarborough!.skills,observation:4,lore:1}};
 content.assets=[...baseGameAssets]; state.players[0]!.assetIds=["asset_45_automatic"];
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword && id!=="artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 content.clues=[{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"];
 const good=(r:ReturnType<typeof executeCommand>)=>{if(!r.ok) throw new Error(r.error.code);return r.state;};
 const choose=(s:typeof state, ids:string[])=>good(executeCommand(structuredClone(s),"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,{...spellContext,rollDie:()=>1}));
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}));
 const roll=choose(start,["trish-key:0:1"]); const cost=choose(roll,[]); expect(cost.pendingDecision!.optionIds).not.toContain("accept-silver-key");
 const paid=choose(cost,[option]); const done=option==="skip"?choose(paid,["skip"]):paid; expect(done.players[0]!.sanity).toBe(option==="skip"?2:5); expect(done.players[0]!.clues).toBe(option==="accept"?0:1); expect(done.players[0]!.assetIds).toContain("asset_45_automatic");
 if(option==="accept") expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each([false, true])("prevents the Lore loss for self Trish with Key and Statue, sword=%s", sword => {
 const {state, content}=keyWorldFixture(); const statue="artifact_grotesque_statue", blade="artifact_sword_of_saint_jerome", card="encounter_other_world_01";
 state.players[0]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(statue,...(sword?[blade]:[]));
 state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==statue && (!sword || id!==blade));
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 const good=(r:ReturnType<typeof executeCommand>)=>{if(!r.ok) throw new Error(r.error.code);return r.state;};
 const choose=(s:typeof state, ids:string[], die=1)=>good(executeCommand(structuredClone(s),"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,{...spellContext,rollDie:()=>die}));
 const first=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}));
 const lore=choose(first,[],1); expect(lore.activeGateIds).toEqual([]); expect(lore.privateState.deckOrderById.gates).toContain("gate");
 const reaction=choose(lore,[]); expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
 for(const field of ["checkpoint","gate","queue","statue"]) {
  const bad=structuredClone(reaction); if(field==="checkpoint") delete bad.privateState.silverKeyEncounter; if(field==="gate") bad.activeGateIds=["gate"]; if(field==="queue") bad.pendingLocationEncounter!.queue=[]; if(field==="statue") bad.players[0]!.artifactIds=bad.players[0]!.artifactIds!.filter(id=>id!==statue);
  const before=structuredClone(bad); let rolls=0; const r=executeCommand(bad,"host",{type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:[`${statue}:silver-key`]},content,{...spellContext,rollDie:()=>{rolls++;return 6;}}); expect(r.ok).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0);
 }
 const done=choose(reaction,[`${statue}:silver-key`]); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.privateState.silverKey!.discountUsedRound).toBe(1); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it("uses a physical Clue for Statue after Trish exhausts the Key discount", () => {
 const {state,content}=keyWorldFixture(); const statue="artifact_grotesque_statue", card="encounter_other_world_01";
 state.players[0]!.investigatorId="trish_scarborough"; state.players[0]!.artifactIds!.push(statue);
 content.investigators!.trish_scarborough={...content.investigators!.trish_scarborough!,skills:{...content.investigators!.trish_scarborough!.skills,observation:4}};
 state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==statue); state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 content.clues=[{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"];
 const good=(r:ReturnType<typeof executeCommand>)=>{if(!r.ok)throw new Error(r.error.code);return r.state;};
 const choose=(s:typeof state,ids:string[])=>good(executeCommand(structuredClone(s),"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,{...spellContext,rollDie:()=>1}));
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1})); const rolled=choose(start,["trish-key:0:1"]); const cost=choose(rolled,[]); const reaction=choose(cost,["skip"]);
 expect(reaction.pendingDecision!.optionIds).toContain(statue); expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
 const done=choose(reaction,[statue]); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.players[0]!.clues).toBe(0); expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
