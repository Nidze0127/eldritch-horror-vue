import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
it("closes the Gate without inventing a Clue when the supply is exhausted", () => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome", box="artifact_gate_box", card="encounter_other_world_07";
 state.players[0]!.investigatorId="norman_withers"; content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!}; holdSpell(state,"spell_feed_the_mind_01"); state.players[0]!.artifactIds!.push(sword, box, "artifact_grotesque_statue"); state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!=="artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];

 const ctx={...spellContext,rollDie:()=>6}; const first=resolveOtherWorldEncounter(state,"host","gate",content,ctx); if(!first.ok) throw new Error(first.error.code);
 expect(first.state.activeTest!.dicePool).toBe(Math.max(1,content.investigators.norman_withers!.skills.will));
 const second=executeCommand(first.state,"host",{type:"RESOLVE_DECISION",decisionId:first.state.pendingDecision!.id,selectedOptionIds:[]},content,ctx); if(!second.ok) throw new Error(second.error.code);
 expect(second.state.activeTest!.dicePool).toBe(content.investigators.norman_withers!.skills.strength+1);
 const done=executeCommand(second.state,"host",{type:"RESOLVE_DECISION",decisionId:second.state.pendingDecision!.id,selectedOptionIds:[]},content,ctx); if(!done.ok) throw new Error(done.error.code);
 expect(done.state.activeGateIds).toEqual([]); expect(done.state.privateState.deckOrderById.gates).toContain("gate"); expect(done.state.otherWorldDiscardIds).toEqual([card]); expect(done.state.players[0]!.clues).toBe(0); expect(done.state.players[1]!.clues).toBe(0); expect(done.state.privateState.tokenPoolById["held_clues:host"]).toEqual([]);
});
