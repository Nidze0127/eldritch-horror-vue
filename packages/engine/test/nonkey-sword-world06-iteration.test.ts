import { expect, it } from "vitest";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("offers the Past Spell after closing the Gate with a non-Key Sword", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06";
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
  const {state, content} = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06";
  state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  return {state, content};
}
function choose(state: GameState, content: ReturnType<typeof fixture>["content"], options: string[], roll = 6) {
  return executeCommand(state, "host", {type:"RESOLVE_DECISION", decisionId:state.pendingDecision!.id, selectedOptionIds:options}, content, {...spellContext, rollDie: () => roll});
}
it.each(["accept", "skip"])("resolves the Past Spell choice: %s", option => {
  const {state, content} = fixture();
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 6});
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.activeGateIds).toEqual([]);
  const done = choose(JSON.parse(JSON.stringify(start.state)), content, [option]);
  if (!done.ok) throw new Error(done.error.code);
  expect(Boolean(done.state.players[0]!.delayed)).toBe(option === "accept");
  expect(done.state.privateState.spells!.heldByPlayer.host).toHaveLength(option === "accept" ? 1 : 0);
  expect(done.state.privateState.deckOrderById.gates!.filter(id => id === "gate")).toHaveLength(1);
  expect(done.state.otherWorldDiscardIds!.filter(id => id === "encounter_other_world_06")).toHaveLength(1);
});
it.each(["seal", "gate", "queue", "sword", "tree", "spell"])("rejects corrupted %s before the Spell choice", field => {
  const {state, content} = fixture();
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 6});
  if (!start.ok) throw new Error(start.error.code);
  const bad = structuredClone(start.state), rules = structuredClone(content);
  if (field === "seal") { delete bad.privateState.trishWorldEncounter; delete bad.pendingLocationEncounter!.swordWorldCheckpointRequired; }
  if (field === "gate") bad.activeGateIds = ["gate"];
  if (field === "queue") bad.pendingLocationEncounter!.queue.push({kind:"effects", effects:[{kind:"health",amount:1}]});
  if (field === "sword") bad.players[0]!.artifactIds = [];
  if (field === "tree") rules.otherWorldEncounters!.find(c => c.id === "encounter_other_world_06")!.sections.initial = {kind:"effects",effects:[]};
  if (field === "spell") bad.privateState.spells!.deck.pop();
  const before = structuredClone(bad); let calls = 0;
  const result = executeCommand(bad, "host", {type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:["accept"]}, rules, {...spellContext, rollDie:() => {calls++; return 6;}, shuffle:<T>(items:T[]) => {calls++; return items;}});
  expect(result.ok).toBe(false); expect(bad).toEqual(before); expect(calls).toBe(0);
});
it.each([6, 1])("resolves failed Lore followed by Will roll %s", roll => {
  const {state, content} = fixture(); let calls = 0;
  const firstPool = content.investigators.mark_harrigan!.skills.lore;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie:() => calls++ < firstPool ? 1 : roll});
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.sanity).toBe(roll === 1 ? 4 : 7);
  expect(result.state.activeGateIds).toEqual(["gate"]);
  expect(result.state.otherWorldDiscardIds).toContain("encounter_other_world_06");
});
it("spends a physical Clue to reroll Lore before the Spell choice", () => {
  const {state, content} = fixture(); state.players[0]!.clues = 1;
  content.clues = [{id:"held",locationId:"arkham"}]; state.privateState.tokenPoolById["held_clues:host"] = ["held"]; state.privateState.tokenPoolById.clues = [];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie:() => 6}); if (!start.ok) throw new Error(start.error.code);
  const bad = structuredClone(start.state); bad.privateState.tokenPoolById["held_clues:host"] = []; const before = structuredClone(bad); let calls = 0;
  expect(executeCommand(bad, "host", {type:"RESOLVE_DECISION",decisionId:bad.pendingDecision!.id,selectedOptionIds:["die-0"]}, content, {...spellContext,rollDie:() => {calls++; return 6;}}).ok).toBe(false);
  expect(bad).toEqual(before); expect(calls).toBe(0);
  const next = choose(start.state, content, ["die-0"]); if (!next.ok) throw new Error(next.error.code);
  expect(next.state.players[0]!.clues).toBe(0); expect(next.state.privateState.tokenPoolById.clue_discard).toContain("held");
  expect(next.state.activeGateIds).toEqual([]); expect(next.state.pendingDecision).toBeDefined();
});
it("skips the Spell offer when already delayed", () => {
 const {state,content} = fixture(); state.players[0]!.delayed = true;
 const result = resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:() => 6}); if (!result.ok) throw new Error(result.error.code);
 expect(result.state.pendingDecision).toBeUndefined(); expect(result.state.privateState.spells!.heldByPlayer.host).toEqual([]);
 expect(result.state.otherWorldDiscardIds).toContain("encounter_other_world_06");
});
it("rolls back a failed Spell shuffle", () => {
 const {state,content} = fixture(); const inv = state.privateState.spells!;
 inv.deck = inv.deck.filter(id => id !== "spell_blessing_of_isis_01" && id !== "spell_blessing_of_isis_02");
 inv.heldByPlayer.host = ["spell_blessing_of_isis_01"]; inv.deck.push("spell_blessing_of_isis_02");
 const start = resolveOtherWorldEncounter(state,"host","gate",content,{...spellContext,rollDie:() => 6}); if (!start.ok) throw new Error(start.error.code);
 let cursor = 0, calls = 0; const context = {...spellContext,shuffle:<T>(_items:T[]):T[] => {calls++;cursor++;throw new Error("bad random");},checkpoint:() => {const saved = cursor; return {commit(){},rollback(){cursor=saved;}};}};
 const before = structuredClone(start.state); const result = executeCommand(start.state,"host",{type:"RESOLVE_DECISION",decisionId:start.state.pendingDecision!.id,selectedOptionIds:["accept"]},content,context);
 expect(result).toMatchObject({ok:false,error:{code:"SPELL_RANDOM_INPUT_INVALID"}}); expect(calls).toBe(1); expect(cursor).toBe(0); expect(start.state).toEqual(before);
});

it.each(["norman", "trish", "other artifact", "duplicate sword", "altered tree", "invalid clue"])("rejects unsupported %s before The Past draw", variant => {
  const original = fixture(), state = original.state, content = structuredClone(original.content);
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06";
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "other artifact") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_grotesque_statue"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  if (variant === "duplicate sword") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "altered tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = {kind:"effects", effects:[]};
  if (variant === "invalid clue") state.players[0]!.clues = 1;
  const before = structuredClone(state); let calls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => {calls++; return 6;}, shuffle: <T>(items:T[]) => {calls++; return items;}});
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(calls).toBe(0);
});
