import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it("closes The Past Gate after declining the delayed Clue reward with the Sword", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", key = "artifact_the_silver_key", card = "encounter_other_world_05";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const done = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

function fixture() {
  const { state, content: original } = keyWorldFixture(); const content = structuredClone(original);
  const sword = "artifact_sword_of_saint_jerome", key = "artifact_the_silver_key", card = "encounter_other_world_05";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{id:"c1", locationId:"arkham"}, {id:"c2", locationId:"london"}, {id:"c3", locationId:"rome"}];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["c1"]; state.privateState.tokenPoolById.clues = ["c2", "c3"];
  return {state, content};
}
it.each(["accept", "skip"])("resolves the %s reward and closes the original Gate", choice => {
  const {state, content} = fixture(); const ctx = {...spellContext, rollDie: () => 6};
  const start = resolveOtherWorldEncounter(state,"host","gate",content,ctx); if (!start.ok) throw new Error(start.error.code);
  const offer = executeCommand(start.state,"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:[]},content,ctx); if (!offer.ok) throw new Error(offer.error.code);
  const restored = JSON.parse(JSON.stringify(offer.state));
  const done = executeCommand(restored,"host",{type:"RESOLVE_DECISION",decisionId:restored.pendingDecision.id,selectedOptionIds:[choice]},content,ctx); if (!done.ok) throw new Error(done.error.code);
  expect(!!done.state.players[0]!.delayed).toBe(choice === "accept");
  expect(done.state.privateState.tokenPoolById["held_clues:host"]).toEqual(choice === "accept" ? ["c1","c2","c3"] : ["c1"]);
  expect(done.state.activeGateIds).toEqual([]); expect(done.state.privateState.deckOrderById.gates!.filter(id => id === "gate")).toHaveLength(1);
  expect(done.state.otherWorldDiscardIds.filter(id => id === "encounter_other_world_05")).toHaveLength(1);
});
it.each([1, 6])("resolves failed Influence followed by Strength %i", die => {
  const {state, content} = fixture(); state.players[0]!.health = 6;
  const start = resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}); if (!start.ok) throw new Error(start.error.code);
  const strength = executeCommand(start.state,"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:[]},content,{...spellContext,rollDie:()=>die}); if (!strength.ok) throw new Error(strength.error.code);
  const done = executeCommand(strength.state,"host",{type:"RESOLVE_DECISION",decisionId:strength.state.pendingDecision!.id,selectedOptionIds:[]},content,spellContext); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.health).toBe(die === 1 ? 0 : 6); expect(!!done.state.pendingDefeat).toBe(die === 1);
  expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds.filter(id => id === "encounter_other_world_05")).toHaveLength(1);
});
it("spends the exact physical Clue for a reroll", () => {
  const {state,content} = fixture(); const start = resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>1}); if (!start.ok) throw new Error(start.error.code);
  const next = executeCommand(start.state,"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:["die-0"]},content,{...spellContext,rollDie:()=>6}); if (!next.ok) throw new Error(next.error.code);
  expect(next.state.players[0]!.clues).toBe(0); expect(next.state.privateState.tokenPoolById.clue_discard).toEqual(["c1"]);
});
it.each(["seal", "gate", "queue", "sword", "tree", "clue"])("rejects altered %s without mutation or randomness", field => {
  const {state,content} = fixture(); const start = resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>6}); if (!start.ok) throw new Error(start.error.code);
  const bad = structuredClone(start.state), rules = structuredClone(content);
  if (field === "seal") { delete bad.privateState.trishWorldEncounter; delete bad.pendingLocationEncounter!.swordWorldCheckpointRequired; }
  if (field === "gate") bad.activeGateIds = [];
  if (field === "queue") bad.pendingLocationEncounter!.queue.push({kind:"effects",effects:[{kind:"health",amount:1}]});
  if (field === "sword") bad.players[0]!.artifactIds = [];
  if (field === "tree") rules.otherWorldEncounters!.find(c=>c.id === "encounter_other_world_05")!.sections.initial = {kind:"effects",effects:[]};
  if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
  const before = structuredClone(bad); let calls = 0;
  const result = executeCommand(bad,"host",{type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:[]},rules,{...spellContext,rollDie:()=>{calls++;return 6;},shuffle:<T>(items:T[])=>{calls++;return items;}});
  expect(result.ok).toBe(false); expect(bad).toEqual(before); expect(calls).toBe(0);
});
it.each(["norman", "trish", "self trish", "owner statue", "peer artifact", "duplicate sword", "tree", "clue"])("rejects unsupported %s before draw", field => {
  const {state, content} = fixture(); const sword = "artifact_sword_of_saint_jerome";
  if (field === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (field === "self trish") state.players[0]!.investigatorId = "trish_scarborough";
  if (field === "owner statue") { state.players[0]!.artifactIds!.push("artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (field === "trish") {state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;}
  if (field === "peer artifact") {state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_the_silver_key"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_the_silver_key");}
  if (field === "duplicate sword") state.privateState.deckOrderById.artifacts!.push(sword);
  if (field === "tree") content.otherWorldEncounters!.find(c => c.id === "encounter_other_world_05")!.sections.initial = {kind:"effects",effects:[]};
  if (field === "clue") state.privateState.tokenPoolById["held_clues:host"] = [];
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>{rolls++;return 6;},shuffle:<T>(items:T[])=>{rolls++;return items;}});
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(rolls).toBe(0);
});
