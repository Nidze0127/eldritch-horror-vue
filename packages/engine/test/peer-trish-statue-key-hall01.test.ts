import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("requires peer Trish consent before spending the Key discount, then prevents the loss with a physical Clue", () => {
 const {state, content} = keyWorldFixture();
 const statue = "artifact_grotesque_statue", card = "encounter_other_world_01";
 state.players[0]!.artifactIds!.push(statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.investigators!.mark_harrigan = {...content.investigators!.mark_harrigan!, skills: {...content.investigators!.mark_harrigan!.skills, observation: 3}};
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
 expect(reaction.pendingDecision!.optionIds).toContain(statue);
 const done = choose(reaction,"host",[statue]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["option-0", "option-1", "fail"])("keeps peer consent, Statue, and %s after Gate closure", outcome => {
 const {state, content} = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_01";
 content.investigators = { ...content.investigators, mark_harrigan: { ...content.investigators!.mark_harrigan!, skills: { ...content.investigators!.mark_harrigan!.skills, observation: 3 } } };
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{id:"clue-0", locationId:"arkham"}, {id:"clue-1", locationId:"arkham"}]; state.privateState.tokenPoolById.clues = ["clue-0"]; state.privateState.tokenPoolById["held_clues:host"] = ["clue-1"]; state.players[0]!.clues = 1;
 let nextId = 0; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, ids: string[], die = 1) => good(executeCommand(structuredClone(s), player, {type:"RESOLVE_DECISION", decisionId:s.pendingDecision!.id, selectedOptionIds:ids}, content, {...spellContext, createId:()=>`hall-${nextId++}`, rollDie:()=>die}));
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie:()=>6}));
 const firstConsent = choose(first,"host",["trish-clue:0:1"]); const firstApproved = choose(firstConsent,"guest",["allow"]); const firstRoll = choose(firstApproved,"host",["trish-clue:0:1"],6); expect(firstRoll.privateState.tokenPoolById.clue_discard).toContain("clue-1");
 const lore = choose(firstRoll, "host", [], 1); expect(lore.activeGateIds).toEqual([]); expect(lore.privateState.deckOrderById.gates).toContain("gate");
 const consent = choose(lore, "host", ["trish-key:0:1"]); expect(consent.pendingDecision!.playerId).toBe("guest"); expect(consent.pendingDecision!.id).not.toBe(firstConsent.pendingDecision!.id);
 for (const field of ["peer", "binding", "gate", "checkpoint", "queue"]) {
  const bad = structuredClone(consent); if(field==="peer") bad.players[1]!.locationId="rome"; if(field==="binding") delete bad.pendingLocationEncounter!.trishPeer; if(field==="gate") bad.activeGateIds=["gate"]; if(field==="checkpoint") delete bad.privateState.silverKeyEncounter; if(field==="queue") bad.pendingLocationEncounter!.queue.push({kind:"effects",effects:[{kind:"health",amount:1}]});
  const before = structuredClone(bad); let rolls=0; const result=executeCommand(bad,"guest",{type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:["allow"]},content,{...spellContext,rollDie:()=>{rolls++;return 6;}}); expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(bad).toEqual(before);
 }
 const approved = choose(consent,"guest",["allow"]); const rolled = choose(approved,"host",["trish-key:0:1"],outcome === "fail" ? 1 : 6);
 const next = choose(rolled,"host",[]); const done = outcome === "fail" ? next : choose(next,"host",[outcome]);
 if(outcome === "fail") expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-2);
 if(outcome === "option-0") expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 if(outcome === "option-1") expect(done.privateState.spells!.heldByPlayer.host).toContain(state.privateState.spells!.deck.at(-1));
 expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.activeGateIds).toEqual([]);
});


it.each(["allow", "decline"])("requires peer consent with Statue before a physical Clue reroll: %s", answer => {
 const { state, content } = keyWorldFixture();
 content.investigators = { ...content.investigators, mark_harrigan: { ...content.investigators!.mark_harrigan!, skills: { ...content.investigators!.mark_harrigan!.skills, observation: 3 } } };
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_01";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 let die = 1; const ctx = { ...spellContext, rollDie: () => die };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, ids: string[]) => good(executeCommand(structuredClone(s), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const consent = choose(start, "host", ["trish-clue:0:1"]);
 expect(consent.pendingDecision!.playerId).toBe("guest"); expect(consent.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 expect(executeCommand(consent, "host", { type: "RESOLVE_DECISION", decisionId: consent.pendingDecision!.id, selectedOptionIds: [answer] }, content, ctx).ok).toBe(false);
 const approved = choose(consent, "guest", [answer]); expect(approved.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 die = 2; const rolled = choose(approved, "host", [answer === "allow" ? "trish-clue:0:1" : "die-0"]);
 expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0"); expect(rolled.activeTest!.dice.filter(value => value === 2)).toHaveLength(answer === "allow" ? 2 : 1);
 const offer = choose(rolled, "host", []); const done = choose(offer, "host", ["accept-silver-key"]);
 expect(done.privateState.silverKey!.discountUsedRound).toBe(1); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});


it("prevents Lore loss with a physical Clue after peer declines and the discount is exhausted", () => {
 const {state,content}=keyWorldFixture(); const statue="artifact_grotesque_statue", card="encounter_other_world_01";
 state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 state.players[1]!.investigatorId="trish_scarborough"; state.players[1]!.locationId=state.players[0]!.locationId;
 content.clues=[{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"];
 content.investigators!.mark_harrigan={...content.investigators!.mark_harrigan!,skills:{...content.investigators!.mark_harrigan!.skills,observation:3,lore:2}};
 const good=(r:ReturnType<typeof executeCommand>)=>{if(!r.ok)throw new Error(r.error.code);return r.state;};
 const choose=(s:typeof state,player:string,ids:string[],die=1)=>good(executeCommand(structuredClone(s),player,{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,{...spellContext,rollDie:()=>die}));
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}));
 const consent=choose(start,"host",["trish-key:0:1"]); const approved=choose(consent,"guest",["decline"]);
 const rolled=choose(approved,"host",["silver-key-discount:0"],6); const lore=choose(rolled,"host",[],1);
 expect(lore.activeGateIds).toEqual([]); expect(lore.privateState.deckOrderById.gates).toContain("gate");
 const reaction=choose(lore,"host",[]); expect(reaction.pendingDecision!.optionIds).toContain(statue);
 const done=choose(reaction,"host",[statue]); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0"); expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.activeGateIds).toEqual([]);
});

it("keeps Norman with peer Trish and Statue unsupported", () => {
 const {state,content}=keyWorldFixture(); const statue="artifact_grotesque_statue", card="encounter_other_world_01";
 state.players[0]!.investigatorId="norman_withers"; state.players[0]!.artifactIds!.push(statue);
 state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==statue);
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 state.players[1]!.investigatorId="trish_scarborough"; state.players[1]!.locationId=state.players[0]!.locationId;
 const result=resolveOtherWorldEncounter(state,"host","gate",content,spellContext); expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
});
