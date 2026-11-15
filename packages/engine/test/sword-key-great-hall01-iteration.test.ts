import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult, type GameState } from "../src/index.js";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
const card = "encounter_other_world_01";
function good(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code); return r.state; }
function fixture() {
 const f = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome"; f.state.players[0]!.artifactIds!.push(sword); f.state.privateState.deckOrderById.artifacts = f.state.privateState.deckOrderById.artifacts!.filter(id => id !== sword); const deck = f.state.privateState.deckOrderById["encounter:other_world"]!;
 f.state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)]; return f;
}
function choose(s: GameState, content: ReturnType<typeof fixture>["content"], option: string[], roll = 6) {
 return executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option }, content, { ...spellContext, rollDie: () => roll });
}
it("closes the bound Gate and gains one physical random Spell after restored choice", () => {
 const {state, content} = fixture();
 const observation = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const lore = good(choose(observation, content, []));
 expect(lore.activeGateIds).toEqual([]); expect(lore.pendingLocationEncounter!.gateClosed).toBe(true);
 const choice = good(choose(lore, content, []));
 expect(choice.pendingDecision!.optionLabels!["option-1"]).toBe("Gain 1 random Spell");
 const foreign = executeCommand(choice, "guest", { type: "RESOLVE_DECISION", decisionId: choice.pendingDecision!.id, selectedOptionIds: ["option-1"] }, content, spellContext);
 expect(foreign.ok).toBe(false);
 const done = good(choose(choice, content, ["option-1"]));
 expect(done.privateState.spells!.heldByPlayer.host).toEqual([state.privateState.spells!.deck.at(-1)]);
 expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.activeGateIds).toEqual([]);
 expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: choice.pendingDecision!.id, selectedOptionIds: ["option-1"] }, content, spellContext).ok).toBe(false);
});
it.each(["gate", "spell", "seal"])("rejects corrupted restored post-closure %s before reward", field => {
 const {state, content} = fixture();
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const choice = good(choose(good(choose(start, content, [])), content, []));
 if (field === "gate") choice.activeGateIds = ["gate"];
 if (field === "spell") choice.privateState.spells!.deck.pop();
 if (field === "seal") delete choice.privateState.silverKeyEncounter;
 const before = structuredClone(choice); expect(choose(choice, content, ["option-1"]).ok).toBe(false); expect(choice).toEqual(before);
});
it("binds the Sword and original tree after closing the Gate", () => {
 const {state, content} = fixture();
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const choice = good(choose(good(choose(start, content, [])), content, []));
 const missing = structuredClone(choice); missing.players[0]!.artifactIds = missing.players[0]!.artifactIds!.filter(id => id !== "artifact_sword_of_saint_jerome");
 expect(choose(missing, content, ["option-1"]).ok).toBe(false);
 const altered = structuredClone(content); altered.otherWorldEncounters = altered.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
 expect(choose(choice, altered, ["option-1"]).ok).toBe(false);
});
it("uses the free Key reroll independently in both tests", () => {
 const {state, content} = fixture();
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
 const firstReroll = good(choose(first, content, ["silver-key-reroll:0"], 6));
 const second = good(choose(firstReroll, content, [], 1));
 expect(second.activeTest!.skill).toBe("lore");
 const secondReroll = good(choose(second, content, ["silver-key-reroll:0"], 6));
 const reward = good(choose(secondReroll, content, []));
 expect(reward.pendingDecision!.optionIds).toContain("option-1");
 expect(reward.privateState.silverKey!.discountUsedRound).toBeUndefined();
});
it("awards the physical Clue after the Gate closes", () => {
 const {state, content} = fixture();
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0"];
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const choice = good(choose(good(choose(start, content, [])), content, []));
 const done = good(choose(choice, content, ["option-0"]));
 expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each(["accept-silver-key", "skip"])("resolves failed Observation payment %s", option => {
 const {state, content} = fixture();
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
 const offer = good(choose(start, content, [], 1));
 expect(offer.pendingDecision!.optionIds).toContain(option);
 const done = good(choose(offer, content, [option], 1));
 expect(done.players[0]!.sanity).toBe(option === "skip" ? 4 : 7);
 expect(done.privateState.silverKey!.discountUsedRound).toBe(option === "skip" ? undefined : 1);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it("rejects malformed random Spell effects", () => {
 for (const effect of [{kind:"spell",amount:2}, {kind:"spell",amount:1,id:"spell_mists_of_releh"}, {kind:"spell",amount:-1}, {kind:"spell",amount:1,trait:"ritual"}, {kind:"spell",amount:1,trait:"incantation"}]) {
  expect(parseLocationEncounterInstruction({kind:"effects",effects:[effect]})).toBeUndefined();
 }
});
it("rolls back consumed random input when a duplicate Spell shuffle fails", () => {
 const {state, content} = fixture();
 const inv = state.privateState.spells!; inv.deck = inv.deck.filter(id => id !== "spell_blessing_of_isis_01" && id !== "spell_blessing_of_isis_02");
 inv.heldByPlayer.host = ["spell_blessing_of_isis_01"]; inv.deck.push("spell_blessing_of_isis_02");
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const choice = good(choose(good(choose(start, content, [])), content, []));
 let cursor = 0, rolledBack = false;
 const context = { ...spellContext, shuffle: <T>(_items: T[]): T[] => { cursor++; throw new Error("invalid random input"); }, checkpoint: () => { const saved = cursor; return { commit() {}, rollback() { cursor = saved; rolledBack = true; } }; } };
 const before = structuredClone(choice);
 const result = executeCommand(choice, "host", { type: "RESOLVE_DECISION", decisionId: choice.pendingDecision!.id, selectedOptionIds: ["option-1"] }, content, context);
 expect(result).toMatchObject({ok:false,error:{code:"SPELL_RANDOM_INPUT_INVALID"}}); expect(rolledBack).toBe(true); expect(cursor).toBe(0); expect(choice).toEqual(before);
});
it("keeps the Gate closed after failed Lore and loses two Sanity", () => {
 const {state, content} = fixture();
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const lore = good(choose(start, content, [], 1));
 const done = good(choose(lore, content, [], 1));
 expect(done.players[0]!.sanity).toBe(5); expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it("pays an actual physical Clue without consuming the Key discount", () => {
 const {state, content} = fixture(); content.clues = [{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
 const offer = good(choose(start, content, [], 1)); const done = good(choose(offer, content, ["accept"], 1));
 expect(done.players[0]!.clues).toBe(0); expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]); expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
});
it.each(["tree", "duplicate", "norman", "trish", "statue", "key-deck", "key-peer"])("rejects unsupported %s before drawing or rolling", mutation => {
 const { state, content } = fixture();
 if (mutation === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
 if (mutation === "duplicate") content.otherWorldEncounters = [...content.otherWorldEncounters!, content.otherWorldEncounters!.find(c => c.id === card)!];
 if (mutation === "norman") state.players[0]!.investigatorId = "norman_withers";
 if (mutation === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
 if (mutation === "statue") { state.players[0]!.artifactIds!.push("artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
 if (mutation === "key-deck" || mutation === "key-peer") {
  state.players[0]!.artifactIds = state.players[0]!.artifactIds!.filter(id => id !== "artifact_the_silver_key");
  if (mutation === "key-deck") state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  else { state.players[1]!.artifactIds = ["artifact_the_silver_key"]; state.players[1]!.locationId = "rome"; }
 }
 const before = structuredClone(state); let rolls = 0;
 expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
 expect(state).toEqual(before); expect(rolls).toBe(0);
});
