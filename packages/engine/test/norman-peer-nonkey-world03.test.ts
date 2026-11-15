import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("requires peer Trish consent before Norman spends Sanity without the Key", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const card = "encounter_other_world_03";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const consent = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["trish-norman:0:1"] }, content, ctx);
  if (!consent.ok) throw new Error(consent.error.code);
  expect(consent.state.pendingDecision!.playerId).toBe("guest");
  expect(consent.state.players[0]!.sanity).toBe(state.players[0]!.sanity);
});

it.each(["allow", "decline"])("charges one Sanity after peer %s and closes the Gate", answer => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const card = "encounter_other_world_03"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, player: string, options: string[], ctx = fail) => good(executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const consent = choose(start, "host", ["trish-norman:0:1"]);
  expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity);
  for (const mutate of [(s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.players[1]!.locationId = "rome"; }, (s: typeof state) => { delete s.privateState.trishWorldEncounter; }, (s: typeof state) => { s.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [] }); }]) {
    const changed = structuredClone(consent); mutate(changed); const before = structuredClone(changed); let rolls = 0;
    const result = executeCommand(changed, "guest", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: [answer] }, content, { ...fail, rollDie: () => { rolls++; return 1; } });
    expect(result.ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(0);
  }
  const approved = choose(consent, "guest", [answer]);
  const rolled = choose(approved, "host", [answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0"], success);
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
  expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(rolled.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
  const will = choose(rolled, "host", [], success);
  const done = choose(will, "host", [], success);
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("spends a physical Clue only after consent and offers fresh consent on Will", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const card = "encounter_other_world_03"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  let id = 0; const ctx = { ...spellContext, createId: () => `decision-${id++}`, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, player: string, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const consent = choose(start, "host", ["trish-clue:0:1"]);
  expect(consent.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  const approved = choose(consent, "guest", ["allow"]);
  expect(approved.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  const rolled = choose(approved, "host", ["trish-clue:0:1"]);
  expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  const will = choose(rolled, "host", []);
  const second = choose(will, "host", ["trish-norman:0:1"]);
  expect(second.pendingDecision!.playerId).toBe("guest"); expect(second.pendingDecision!.id).not.toBe(consent.pendingDecision!.id);
  const denied = choose(second, "guest", ["decline"]);
  const done = choose(denied, "host", ["norman-sanity:0"]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each([1, 6])("keeps Gate closed through Will consent and resolves reward with %i", die => {
 const {state, content} = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers";
 content.investigators = {...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")!}; holdSpell(state, "spell_feed_the_mind_01");
 state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{id:"condition_paranoia_01",kind:"paranoia",trait:"madness"}]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 content.clues = [{id:"reward",locationId:"arkham"}]; state.privateState.tokenPoolById.clues = ["reward"];
 const card = "encounter_other_world_03"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 const pass = {...spellContext,rollDie:() => 6}, roll = {...spellContext,rollDie:() => die};
 const good = (r: ReturnType<typeof executeCommand>) => {if (!r.ok) throw new Error(r.error.code); return r.state;};
 const choose = (s: typeof state, player: string, ids: string[], ctx = roll) => executeCommand(JSON.parse(JSON.stringify(s)), player, {type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,ctx);
 const start = good(resolveOtherWorldEncounter(state,"host","gate",content,pass));
 const will = good(choose(start,"host",[],roll)); expect(will.activeGateIds).toEqual([]); expect(will.privateState.deckOrderById.gates).toContain("gate");
 const consent = good(choose(will,"host",["trish-norman:0:1"])); expect(consent.pendingDecision!.playerId).toBe("guest");
 for (const mutate of [(s: typeof state) => {s.activeGateIds = ["gate"];}, (s: typeof state) => {delete s.privateState.trishWorldEncounter;}, (s: typeof state) => {s.players[1]!.locationId = "rome";}, (s: typeof state) => {s.pendingLocationEncounter!.queue.push({kind:"effects",effects:[]});}]) {
  const changed = structuredClone(consent); mutate(changed); const before = structuredClone(changed); let rolls = 0;
  expect(choose(changed,"guest",["allow"],{...roll,rollDie:() => {rolls++;return 6;}}).ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(0);
 }
 const approved = good(choose(consent,"guest",["allow"])); const after = good(choose(approved,"host",["trish-norman:0:1"],roll));
 const done = after.pendingDecision ? good(choose(after,"host",[],roll)) : after;
 expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(die === 6 ? ["reward"] : []);
});
it.each(["accept", "skip"])("resolves City 03 physical Clue choice with peer Trish %s", option => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const card = "encounter_other_world_03"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(choice, "host", { type: "RESOLVE_DECISION", decisionId: choice.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx));
  expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(option === "accept" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toHaveLength(option === "accept" ? 1 : 0);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (option === "skip" ? 2 : 0));
  expect((done.players[0]!.conditionIds ?? []).includes("condition_paranoia_01")).toBe(option === "skip");
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});



it.each(["accept-norman", "used"])("handles failed Lore cost with peer and Norman substitution %s", mode => {
 const {state, content} = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers";
 content.investigators = {...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")!}; holdSpell(state,"spell_feed_the_mind_01");
 state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{id:"condition_paranoia_01",kind:"paranoia",trait:"madness"}]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 content.clues = [{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues=1; state.privateState.tokenPoolById["held_clues:host"]=["clue-0"];
 const card="encounter_other_world_03"; state.privateState.deckOrderById["encounter:other_world"]=[card,...content.otherWorldEncounterIds!.filter(id=>id!==card)];
 const ctx={...spellContext,rollDie:()=>1}; const good=(r:ReturnType<typeof executeCommand>)=>{if(!r.ok) throw new Error(r.error.code);return r.state;};
 const choose=(s:typeof state,p:string,ids:string[])=>good(executeCommand(JSON.parse(JSON.stringify(s)),p,{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:ids},content,ctx));
 const start=good(resolveOtherWorldEncounter(state,"host","gate",content,ctx)); const consent=choose(start,"host",["trish-norman:0:1"]); const declined=choose(consent,"guest",["decline"]);
 const after=mode === "used" ? choose(declined,"host",["norman-sanity:0"]) : start;
 const cost=choose(after,"host",[]);
 expect(cost.pendingDecision!.optionIds.includes("accept-norman")).toBe(mode === "accept-norman");
 const done=choose(cost,"host",[mode === "used" ? "accept" : "accept-norman"]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity-1); expect(done.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
 expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(mode === "used" ? [] : ["clue-0"]); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
