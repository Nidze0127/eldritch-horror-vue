import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each(["seal", "transfer", "duplicate", "statue-transfer", "statue-duplicate", "gate", "tree"])("rejects altered %s during Trish consent atomically", field => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", statue = "artifact_grotesque_statue", card = "encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[0]!.artifactIds!.push(box); state.players[0]!.artifactIds!.push(statue); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box && id !== statue); state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.conditions = [{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 const ctx = {...spellContext, rollDie: () => 1}; const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
 const request = executeCommand(start.state, "host", {type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:["trish-key:0:1"]}, content, ctx); if (!request.ok) throw new Error(request.error.code);
 const changed = structuredClone(request.state), alteredContent = structuredClone(content);
 if (field === "seal") delete changed.privateState.silverKeyEncounter;
 if (field === "transfer") { changed.players[0]!.artifactIds = changed.players[0]!.artifactIds!.filter(id => id !== box); changed.players[1]!.artifactIds=[box]; }
 if (field === "duplicate") changed.privateState.deckOrderById.artifacts!.push(box);
 if (field === "statue-transfer") { changed.players[0]!.artifactIds = changed.players[0]!.artifactIds!.filter(id => id !== statue); changed.players[1]!.artifactIds=[statue]; }
 if (field === "statue-duplicate") changed.privateState.deckOrderById.artifacts!.push(statue);
 if (field === "gate") changed.activeGateIds = [];
 if (field === "tree") alteredContent.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = {kind:"effects",effects:[{kind:"health",amount:1}]};
 const before = structuredClone(changed); let rolls = 0;
 expect(executeCommand(changed, "guest", {type:"RESOLVE_DECISION",decisionId:changed.pendingDecision!.id,selectedOptionIds:["allow"]}, alteredContent, {...ctx,rollDie:()=>{rolls++;return 6;}}).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before);
});
