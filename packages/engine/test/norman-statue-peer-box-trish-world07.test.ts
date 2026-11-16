import { baseGameInvestigators } from "../../content/src/investigators.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("requires peer Trish consent before a Norman with Sword, Key and peer Gate Box owner rerolls in Dreamlands 07", () => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const box = "artifact_gate_box", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_07";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.assets = baseGameAssets; state.players[1]!.assetIds = ["asset_45_automatic"];
  state.players[1]!.artifactIds = [box]; state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const request = executeCommand(choice.state, "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, ctx);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  expect(request.state.activeTest!.dice).toEqual(choice.state.activeTest!.dice);
  expect(executeCommand(request.state, "host", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, ctx)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
});


it.each(["allow", "decline"])("spends Norman Sanity only after peer %s and owner confirmation", answer => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.will = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", card = "encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.assets = baseGameAssets; state.players[1]!.assetIds = ["asset_45_automatic"]; state.players[1]!.artifactIds = [box]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail)); const consent = good(choose(start, "host", ["trish-norman:0:1"]));
 expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(consent.players[0]!.clues).toBe(state.players[0]!.clues); expect(consent.activeTest!.dice).toEqual(start.activeTest!.dice);
 const approved = good(choose(consent, "guest", [answer])); expect(approved.players[0]!.sanity).toBe(state.players[0]!.sanity);
 const rolled = good(choose(approved, "host", [answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0"], pass));
 expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.silverKey!.discountUsedRound).toBeUndefined();
 const second = good(choose(rolled, "host", [], pass)); const done = good(choose(second, "host", [], pass));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.players[1]!.clues).toBe(0); expect(done.players[0]!.clues).toBe(0);
});


it.each(["allow", "decline"])("preserves physical Clue and Dreamlands after peer %s", answer => {
 const { state, content } = keyWorldFixture(); content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.will = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", card = "encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.assets = baseGameAssets; state.players[1]!.assetIds = ["asset_45_automatic"]; state.players[1]!.artifactIds = [box]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, selectedOptionIds: string[], ctx = fail) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 expect(test.activeTest!.dicePool).toBe(content.investigators.norman_withers!.skills.will + 2 + 1);
 const consent = good(choose(test, "host", ["trish-clue:0:1"]));
 for (const mutate of [
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); s.players[1]!.artifactIds!.push("artifact_grotesque_statue"); },
  (s: typeof state) => { s.players[1]!.artifactIds = s.players[1]!.artifactIds!.filter(id => id !== box); },
  (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.players[0]!.artifactIds!.push(box); },
  (s: typeof state) => { s.activeGateIds = []; },
 ]) { const changed = structuredClone(consent); mutate(changed); const before = structuredClone(changed); let rolls = 0; expect(choose(changed, "guest", [answer], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before); }
 const approved = good(choose(JSON.parse(JSON.stringify(consent)), "guest", [answer]));
 const option = answer === "allow" ? "trish-clue:0:1" : "die-0";
 for (const mutate of [
  (s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword); },
  (s: typeof state) => { s.players[1]!.artifactIds = s.players[1]!.artifactIds!.filter(id => id !== box); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); s.players[1]!.artifactIds!.push("artifact_grotesque_statue"); },
 ]) { const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); let rolls = 0; expect(choose(changed, "host", [option], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(rolls).toBe(0); expect(changed).toEqual(before); }
 const rolled = good(choose(approved, "host", [option], success));
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 const second = good(choose(rolled, "host", [], success));
 expect(second.activeTest!.dicePool).toBe(content.investigators.norman_withers!.skills.strength + 1);
 const done = good(choose(second, "host", [], success));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.players[1]!.clues).toBe(0); expect(done.players[0]!.clues).toBe(0); expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
});




it.each(["die-0", "silver-key-discount:0", "silver-key-reroll:0", "norman-sanity:0"])("keeps Gate Box dice pool when using %s", option => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome",box="artifact_gate_box",card="encounter_other_world_07";
 state.players[0]!.investigatorId="norman_withers"; content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!}; holdSpell(state,"spell_feed_the_mind_01"); state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.players[1]!.artifactIds = [box]; state.players[1]!.investigatorId="trish_scarborough"; state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!=="artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)]; content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 content.clues=[{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"];
 const ctx={...spellContext,rollDie:()=>1}; const start=resolveOtherWorldEncounter(state,"host","gate",content,ctx); if(!start.ok) throw new Error(start.error.code);
 const next=executeCommand(JSON.parse(JSON.stringify(start.state)),"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:[option]},content,{...ctx,rollDie:()=>6}); if(!next.ok) throw new Error(JSON.stringify(next.error));
 expect(next.state.players[0]!.sanity).toBe(state.players[0]!.sanity - (option === "norman-sanity:0" ? 1 : 0)); expect(next.state.activeTest!.dice[0]).toBe(6); expect(next.state.activeTest!.dicePool).toBe(start.state.activeTest!.dicePool); expect(next.state.players[0]!.clues).toBe(option==="die-0" ? 0 : 1);
 if(option==="die-0") expect(next.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
});

it.each([[1,1],[6,1]] as const)("keeps Gate open on failed Dreamlands test %i/%i", (will,strength) => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome",box="artifact_gate_box",card="encounter_other_world_07";
 state.players[0]!.investigatorId="norman_withers"; content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!}; holdSpell(state,"spell_feed_the_mind_01"); state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.players[1]!.artifactIds = [box]; state.players[1]!.investigatorId="trish_scarborough"; state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!=="artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)]; content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 const start=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>will}); if(!start.ok) throw new Error(start.error.code);
 let result=executeCommand(start.state,"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:[]},content,{...spellContext,rollDie:()=>strength}); if(!result.ok) throw new Error(result.error.code);
 while(result.state.pendingDecision) {const s=result.state; result=executeCommand(s,"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:s.pendingDecision!.optionIds.includes("accept")?["accept"]:[]},content,spellContext); if(!result.ok) throw new Error(result.error.code);}
 expect(result.state.activeGateIds).toEqual(["gate"]); expect(result.state.otherWorldDiscardIds).toEqual([card]); expect(result.state.players[0]!.delayed).toBe(true); expect((result.state.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(will===1); expect(result.state.players[0]!.health).toBe(state.players[0]!.health-(will===6?2:0));
});

it("refreshes the free Key reroll for Strength after Will", () => {
 const {state,content}=keyWorldFixture(); const sword="artifact_sword_of_saint_jerome",box="artifact_gate_box",card="encounter_other_world_07";
 state.players[0]!.investigatorId="norman_withers"; content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!}; holdSpell(state,"spell_feed_the_mind_01"); state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.players[1]!.artifactIds = [box]; state.players[1]!.investigatorId="trish_scarborough"; state.players[1]!.locationId=state.players[0]!.locationId; state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>id!==sword&&id!==box&&id!=="artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)]; content.conditions=[{id:"condition_hallucinations_01",kind:"hallucinations",trait:"madness"}]; state.privateState.tokenPoolById["condition:hallucinations"]=["condition_hallucinations_01"];
 const fail={...spellContext,rollDie:()=>1}, pass={...spellContext,rollDie:()=>6}; const start=resolveOtherWorldEncounter(state,"host","gate",content,fail); if(!start.ok) throw new Error(start.error.code);
 const reroll=executeCommand(start.state,"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:["silver-key-reroll:0"]},content,pass); if(!reroll.ok) throw new Error(reroll.error.code);
 expect(reroll.state.activeTest!.dice[0]).toBe(6); expect(reroll.state.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0"); expect(reroll.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
 const strength=executeCommand(reroll.state,"host",{type:"RESOLVE_DECISION",decisionId:reroll.state.pendingDecision!.id,selectedOptionIds:[]},content,fail); if(!strength.ok) throw new Error(strength.error.code);
 expect(strength.state.activeTest!.skill).toBe("strength"); expect(strength.state.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
 const badBox=structuredClone(strength.state); badBox.players[1]!.artifactIds = badBox.players[1]!.artifactIds!.filter(id => id !== box); badBox.players[0]!.artifactIds!.push(box);
 const boxBefore=structuredClone(badBox); expect(executeCommand(badBox,"host",{type:"RESOLVE_DECISION",decisionId:badBox.pendingDecision!.id,selectedOptionIds:["silver-key-reroll:0"]},content,fail).ok).toBe(false); expect(badBox).toEqual(boxBefore);
 const tampered=structuredClone(strength.state); tampered.players[0]!.artifactIds=tampered.players[0]!.artifactIds!.filter(id=>id!=="artifact_grotesque_statue"); tampered.players[1]!.artifactIds!.push("artifact_grotesque_statue"); const before=structuredClone(tampered); let rolls=0;
 const rejected=executeCommand(tampered,"host",{type:"RESOLVE_DECISION",decisionId:tampered.pendingDecision!.id,selectedOptionIds:["silver-key-reroll:0"]},content,{...fail,rollDie:()=>{rolls++; return 6;}}); expect(rejected.ok).toBe(false); expect(rolls).toBe(0); expect(tampered).toEqual(before);
});

it.each(["allow", "decline"])("spends the Key discount only after peer %s and owner confirmation", answer => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.will = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", card = "encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.assets = baseGameAssets; state.players[1]!.assetIds = ["asset_45_automatic"]; state.players[1]!.artifactIds = [box]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail)); const consent = good(choose(start, "host", ["trish-key:0:1"]));
 expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(consent.players[0]!.clues).toBe(state.players[0]!.clues); expect(consent.activeTest!.dice).toEqual(start.activeTest!.dice);
 const approved = good(choose(consent, "guest", [answer])); expect(approved.players[0]!.sanity).toBe(state.players[0]!.sanity);
 const rolled = good(choose(approved, "host", [answer === "allow" ? "trish-key:0:1" : "silver-key-discount:0"], pass));
 expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1); expect(rolled.players[0]!.clues).toBe(1); expect(rolled.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 const second = good(choose(rolled, "host", [], pass)); const done = good(choose(second, "host", [], pass));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.players[1]!.clues).toBe(0); expect(done.players[0]!.clues).toBe(1); expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
});


it.each(["duplicate-statue", "tree"])("rejects %s before drawing", scenario => {
 const {state, content} = keyWorldFixture(); const sword="artifact_sword_of_saint_jerome", box="artifact_gate_box", statue="artifact_grotesque_statue", card="encounter_other_world_07";
 state.players[0]!.investigatorId="norman_withers"; content.investigators={...content.investigators,norman_withers:baseGameInvestigators.find(i=>i.id==="norman_withers")!};
 state.players[0]!.artifactIds!.push(sword,statue); state.players[1]!.investigatorId="trish_scarborough"; state.players[1]!.locationId=state.players[0]!.locationId;
 state.players[1]!.artifactIds=scenario === "duplicate-statue" ? [box,statue] : [box];
 if (scenario === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { ...c.sections, initial: { kind: "effects", effects: [] } } } : c);
 state.privateState.deckOrderById.artifacts=state.privateState.deckOrderById.artifacts!.filter(id=>![sword,box,statue].includes(id)); state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 const before=structuredClone(state); let rolls=0; const result=resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>{rolls++;return 1;}});
 expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
