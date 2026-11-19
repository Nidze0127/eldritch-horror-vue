import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type GameState } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

function setup() {
  const fixture = keyWorldFixture(), state = fixture.state, content = structuredClone(fixture.content);
  const sword = "artifact_sword_of_saint_jerome", key = "artifact_the_silver_key", card = "encounter_other_world_13";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{id:"c1", locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["c1"];
  return { state, content };
}
function decide(state: GameState, content: ReturnType<typeof setup>["content"], options: string[], die: number) {
  return executeCommand(state, "host", { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });
}
it.each([[6,6,0,false], [6,1,0,true], [1,6,0,false], [1,1,3,false]] as const)("resolves Will %i and Lore %i", (firstDie, secondDie, loss, delayed) => {
  const { state, content } = setup();
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => firstDie });
  if (!first.ok) throw new Error(first.error.code);
  const second = decide(JSON.parse(JSON.stringify(first.state)), content, [], secondDie);
  if (!second.ok) throw new Error(second.error.code);
  let done = decide(JSON.parse(JSON.stringify(second.state)), content, [], secondDie);
  if (!done.ok) throw new Error(done.error.code);
  if (delayed) done = decide(done.state, content, ["accept"], secondDie);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - loss);
  expect(!!done.state.players[0]!.delayed).toBe(delayed);
  expect(done.state.activeGateIds).toEqual(loss || delayed ? ["gate"] : []);
  expect(done.state.privateState.deckOrderById.gates!.filter(id => id === "gate")).toHaveLength(loss || delayed ? 0 : 1);
  expect(done.state.otherWorldDiscardIds.filter(id => id === "encounter_other_world_13")).toHaveLength(1);
});
it("spends a physical Clue to reroll a die", () => {
  const {state, content} = setup(); content.clues = [{id:"c1", locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["c1"];
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 1}); if (!first.ok) throw new Error(first.error.code);
  const reroll = decide(first.state, content, ["die-0"], 6); if (!reroll.ok) throw new Error(reroll.error.code);
  expect(reroll.state.players[0]!.clues).toBe(0); expect(reroll.state.privateState.tokenPoolById.clue_discard).toEqual(["c1"]);
});
it.each(["seal", "gate", "queue", "sword", "tree", "clue"])("rejects altered %s atomically", field => {
  const {state, content} = setup(); const first = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 6}); if (!first.ok) throw new Error(first.error.code);
  const bad = structuredClone(first.state), rules = structuredClone(content);
  if (field === "seal") { delete bad.privateState.trishWorldEncounter; delete bad.pendingLocationEncounter!.swordWorldCheckpointRequired; }
  if (field === "gate") bad.activeGateIds = [];
  if (field === "queue") bad.pendingLocationEncounter!.queue.push({kind:"effects", effects:[{kind:"health",amount:1}]});
  if (field === "sword") bad.players[0]!.artifactIds = [];
  if (field === "tree") rules.otherWorldEncounters!.find(c => c.id === "encounter_other_world_13")!.sections.initial = {kind:"effects",effects:[]};
  if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
  const before = structuredClone(bad); let rolls = 0;
  const result = executeCommand(bad,"host",{type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:[]},rules,{...spellContext,rollDie:()=>{rolls++;return 6;},shuffle:<T>(items:T[])=>{rolls++;return items;}});
  expect(result.ok).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0);
});
it.each(["norman", "trish", "self trish", "owner statue", "peer artifact", "duplicate sword", "tree", "clue"])("rejects unsupported %s before draw", field => {
  const {state, content} = setup(); const sword = "artifact_sword_of_saint_jerome";
  if (field === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (field === "self trish") state.players[0]!.investigatorId = "trish_scarborough";
  if (field === "owner statue") { state.players[0]!.artifactIds!.push("artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (field === "trish") {state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;}
  if (field === "peer artifact") {state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_the_silver_key"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_the_silver_key");}
  if (field === "duplicate sword") state.privateState.deckOrderById.artifacts!.push(sword);
  if (field === "tree") content.otherWorldEncounters!.find(c => c.id === "encounter_other_world_13")!.sections.initial = {kind:"effects",effects:[]};
  if (field === "clue") state.privateState.tokenPoolById["held_clues:host"] = [];
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:()=>{rolls++;return 6;},shuffle:<T>(items:T[])=>{rolls++;return items;}});
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(rolls).toBe(0);
});
