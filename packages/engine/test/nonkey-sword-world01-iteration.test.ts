import { expect, it } from "vitest";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("closes the Great Hall Gate and offers its reward to a non-Key Sword holder", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_01";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.activeGateIds).toEqual([]);
  expect(result.state.pendingDecision).toBeDefined();
});
import { executeCommand, type GameState } from "../src/index.js";
function fixture() {
 const {state, content} = keyWorldFixture(); const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_01";
 state.players[0]!.artifactIds = [sword]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 return {state,content};
}
function choose(state: GameState, content: ReturnType<typeof fixture>["content"], option: string[]) {
 return executeCommand(state,"host",{type:"RESOLVE_DECISION",decisionId:state.pendingDecision!.id,selectedOptionIds:option},content,{...spellContext,rollDie:()=>6});
}
it.each(["option-0", "option-1"])("resolves reward %s after Gate closure", option => {
 const {state,content}=fixture(); content.clues=[{id:"reward",locationId:"arkham"}]; state.privateState.tokenPoolById.clues=["reward"];
 const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}); if (!start.ok) throw new Error(start.error.code);
 const result=choose(JSON.parse(JSON.stringify(start.state)),content,[option]); if (!result.ok) throw new Error(result.error.code);
 expect(result.state.activeGateIds).toEqual([]); expect(result.state.privateState.deckOrderById.gates!.filter(id=>id==="gate")).toHaveLength(1);
 expect(result.state.otherWorldDiscardIds!.filter(id=>id==="encounter_other_world_01")).toHaveLength(1);
 expect(result.state.players[0]!.clues).toBe(option === "option-0" ? 1 : 0);
 expect(result.state.privateState.spells!.heldByPlayer.host).toHaveLength(option === "option-1" ? 1 : 0);
});
it.each(["seal","gate","queue","sword","tree"])("rejects altered %s before reward", field => {
 const {state,content}=fixture(); const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}); if (!start.ok) throw new Error(start.error.code);
 const bad=structuredClone(start.state), rules=structuredClone(content);
 if(field==="seal") {delete bad.privateState.trishWorldEncounter; delete bad.pendingLocationEncounter!.swordWorldCheckpointRequired;}
 if(field==="gate") bad.activeGateIds=["gate"];
 if(field==="queue") bad.pendingLocationEncounter!.queue.push({kind:"effects",effects:[{kind:"health",amount:1}]});
 if(field==="sword") bad.players[0]!.artifactIds=[];
 if(field==="tree") rules.otherWorldEncounters!.find(c=>c.id==="encounter_other_world_01")!.sections.initial={kind:"effects",effects:[]};
 const before=structuredClone(bad); let calls=0;
 const result=executeCommand(bad,"host",{type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:["option-1"]},rules,{...spellContext,rollDie:()=>{calls++;return 6;},shuffle:<T>(items:T[])=>{calls++;return items;}});
 expect(result.ok).toBe(false); expect(bad).toEqual(before); expect(calls).toBe(0);
});
it.each(["accept","skip"])("resolves failure payment %s with a physical Clue", option => {
 const {state,content}=fixture(); state.players[0]!.clues=1; content.clues=[{id:"held",locationId:"arkham"}]; state.privateState.tokenPoolById["held_clues:host"]=["held"]; state.privateState.tokenPoolById.clues=[];
 const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}); if (!start.ok) throw new Error(start.error.code);
 const afterReroll=choose(start.state,content,[]); if(!afterReroll.ok) throw new Error(afterReroll.error.code);
 const done=choose(JSON.parse(JSON.stringify(afterReroll.state)),content,[option]); if(!done.ok) throw new Error(done.error.code);
 expect(done.state.players[0]!.clues).toBe(option==="accept"?0:1); expect(done.state.players[0]!.sanity).toBe(option==="accept"?7:4);
 expect(done.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(option==="accept"?["held"]:[]); expect(done.state.activeGateIds).toEqual(["gate"]);
 expect(done.state.otherWorldDiscardIds).toContain("encounter_other_world_01");
});
it("loses Sanity after Lore failure with the Gate closed", () => {
 const {state,content}=fixture(); let calls=0; const pool=content.investigators.mark_harrigan!.skills.observation-1;
 const result=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>calls++ < pool ? 6 : 1}); if(!result.ok) throw new Error(result.error.code);
 expect(result.state.players[0]!.sanity).toBe(5); expect(result.state.activeGateIds).toEqual([]); expect(result.state.otherWorldDiscardIds).toContain("encounter_other_world_01");
});
it("takes the failure loss when no Clue can be spent", () => {
 const {state,content}=fixture(); const result=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}); if(!result.ok) throw new Error(result.error.code);
 expect(result.state.players[0]!.sanity).toBe(4); expect(result.state.activeGateIds).toEqual(["gate"]); expect(result.state.otherWorldDiscardIds).toContain("encounter_other_world_01");
});
it("spends a physical Clue on a test reroll before the reward", () => {
 const {state,content}=fixture(); state.players[0]!.clues=1; content.clues=[{id:"held",locationId:"arkham"}]; state.privateState.tokenPoolById["held_clues:host"]=["held"]; state.privateState.tokenPoolById.clues=[];
 const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}); if(!start.ok) throw new Error(start.error.code);
 const next=choose(start.state,content,["die-0"]); if(!next.ok) throw new Error(next.error.code);
 expect(next.state.players[0]!.clues).toBe(0); expect(next.state.privateState.tokenPoolById.clue_discard).toContain("held"); expect(next.state.activeGateIds).toEqual([]);
});
it.each(["norman","trish","other artifact","peer key","duplicate sword","altered tree","invalid clue"])("rejects unsupported %s before draw",variant=>{
 const {state,content}=fixture(); const sword="artifact_sword_of_saint_jerome";
 if(variant==="norman") state.players[0]!.investigatorId="norman_withers";
 if(variant==="trish") {state.players[1]!.investigatorId="trish_scarborough";state.players[1]!.locationId=state.players[0]!.locationId;}
 if(variant==="other artifact") {state.players[1]!.locationId=state.players[0]!.locationId;state.players[1]!.artifactIds=["artifact_grotesque_statue"];state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!=="artifact_grotesque_statue");}
 if(variant==="peer key") {state.players[1]!.locationId=state.players[0]!.locationId;state.players[1]!.artifactIds=["artifact_the_silver_key"];state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!=="artifact_the_silver_key");}
 if(variant==="duplicate sword") state.privateState.deckOrderById.artifacts!.push(sword);
 if(variant==="altered tree") content.otherWorldEncounters!.find(c=>c.id==="encounter_other_world_01")!.sections.initial={kind:"effects",effects:[]};
 if(variant==="invalid clue") state.players[0]!.clues=1;
 const before=structuredClone(state);let calls=0;
 const result=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>{calls++;return 6;},shuffle:<T>(items:T[])=>{calls++;return items;}});
 expect(result.ok).toBe(false);expect(state).toEqual(before);expect(calls).toBe(0);
});
