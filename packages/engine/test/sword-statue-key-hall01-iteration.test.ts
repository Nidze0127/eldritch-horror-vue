import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult, type GameState } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
const card = "encounter_other_world_01", statue = "artifact_grotesque_statue";
function fixture() {
 const f = keyWorldFixture(); f.state.players[0]!.artifactIds!.push(statue, "artifact_sword_of_saint_jerome");
 f.state.privateState.deckOrderById.artifacts = f.state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_sword_of_saint_jerome");
 const deck = f.state.privateState.deckOrderById["encounter:other_world"]!;
 f.state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)]; return f;
}
function good(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code); return r.state; }
function choose(s: GameState, c: ReturnType<typeof fixture>["content"], options: string[], die = 1) {
 return executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, c, { ...spellContext, rollDie: () => die });
}
it("prevents failed Observation's Sanity loss with the Key discount and discards the encounter once", () => {
 const {state, content} = fixture(); const ctx = { ...spellContext, rollDie: () => 1 };
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const cost = good(choose(test, content, [])); const reaction = good(choose(cost, content, ["skip"]));
 expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
 const done = good(choose(reaction, content, [`${statue}:silver-key`]));
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
 expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, ctx).ok).toBe(false);
});
it("prevents failed Lore's Sanity loss after the Gate closes", () => {
 const {state, content} = fixture();
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const lore = good(choose(test, content, [], 1)); expect(lore.activeGateIds).toEqual([]);
 const reaction = good(choose(lore, content, []));
 const done = good(choose(reaction, content, [`${statue}:silver-key`]));
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.privateState.deckOrderById.gates).toContain("gate");
 expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each(["decline", "physical"])('resolves Statue reaction using %s', payment => {
 const {state, content} = fixture(); content.clues = [{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
 const reaction = good(choose(good(choose(test, content, [])), content, ["skip"]));
 const option = payment === "physical" ? statue : "skip";
 const done = good(choose(reaction, content, [option]));
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (payment === "decline" ? 3 : 0));
 expect(done.players[0]!.clues).toBe(payment === "physical" ? 0 : 1);
 expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
 if (payment === "physical") expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
 expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each(["seal", "gate", "statue", "sword", "queue"])('rejects corrupted %s before resolving a reaction', field => {
 const {state, content} = fixture(); const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
 const reaction = good(choose(good(choose(test, content, [])), content, ["skip"]));
 if (field === "seal") delete reaction.privateState.silverKeyEncounter;
 if (field === "gate") reaction.activeGateIds = [];
 if (field === "statue") reaction.players[0]!.artifactIds = reaction.players[0]!.artifactIds!.filter(id => id !== statue);
 if (field === "sword") reaction.players[0]!.artifactIds = reaction.players[0]!.artifactIds!.filter(id => id !== "artifact_sword_of_saint_jerome");
 if (field === "queue") reaction.pendingLocationEncounter!.queue = [];
 const before = structuredClone(reaction); expect(choose(reaction, content, [`${statue}:silver-key`]).ok).toBe(false); expect(reaction).toEqual(before);
});
it.each(["tree", "duplicate", "norman", "trish", "duplicate-sword", "foreign"])('rejects unsupported %s before a draw', field => {
 const {state, content} = fixture();
 if (field === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? {...c, sections: {initial: {kind:"effects", effects:[]}}} : c);
 if (field === "duplicate") state.privateState.deckOrderById.artifacts!.push(statue);
 if (field === "norman") state.players[0]!.investigatorId = "norman_withers";
 if (field === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
 if (field === "foreign") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_ruby_of_rlyeh"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_ruby_of_rlyeh"); }
 if (field === "duplicate-sword") state.privateState.deckOrderById.artifacts!.push("artifact_sword_of_saint_jerome");
 const before = structuredClone(state); let rolls = 0;
 expect(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => {rolls++; return 6;}}).ok).toBe(false);
 expect(state).toEqual(before); expect(rolls).toBe(0);
});
it.each(["option-0", "option-1"])('awards %s after closing the Gate', option => {
 const {state, content} = fixture(); content.clues = [{id:"clue-0",locationId:"arkham"}]; state.privateState.tokenPoolById.clues = ["clue-0"];
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 6}));
 const choice = good(choose(good(choose(test, content, [], 6)), content, [], 6)); expect(choice.activeGateIds).toEqual([]);
 const done = good(choose(choice, content, [option]));
 if (option === "option-0") expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 else expect(done.privateState.spells!.heldByPlayer.host).toEqual([state.privateState.spells!.deck.at(-1)]);
 expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it('offers only a physical Clue after the Key discount was spent', () => {
 const {state, content} = fixture(); content.clues = [{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 1}));
 const rerolled = good(choose(test, content, ["silver-key-discount:0"]));
 const cost = good(choose(rerolled, content, [])); const reaction = good(choose(cost, content, ["skip"]));
 expect(reaction.pendingDecision!.optionIds).toContain(statue); expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
 const done = good(choose(reaction, content, [statue])); expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
});
it('rejects duplicate encounter content before random input', () => {
 const {state, content} = fixture(); content.otherWorldEncounters = [...content.otherWorldEncounters!, content.otherWorldEncounters!.find(c => c.id === card)!];
 let rolls = 0; const before = structuredClone(state);
 expect(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => {rolls++; return 6;}}).ok).toBe(false);
 expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each(["clue", "queue"])("rejects corrupted %s before a reroll and random input", field => {
 const {state, content} = fixture(); content.clues = [{id:"clue-0", locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 1}));
 if (field === "clue") test.privateState.tokenPoolById["held_clues:host"] = [];
 else test.pendingLocationEncounter!.queue = [];
 const before = structuredClone(test); let rolls = 0;
 const r = executeCommand(test, "host", {type:"RESOLVE_DECISION", decisionId:test.pendingDecision!.id, selectedOptionIds:["die-0"]}, content, {...spellContext, rollDie: () => { rolls++; return 6; }});
 expect(r.ok).toBe(false); expect(rolls).toBe(0); expect(test).toEqual(before);
});

it.each(["physical", "discount"])("pays the printed Clue cost using %s", payment => {
 const {state, content} = fixture(); content.clues = [{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 1}));
 const cost = good(choose(test, content, []));
 const done = good(choose(cost, content, [payment === "physical" ? "accept" : "accept-silver-key"]));
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(done.pendingDecision).toBeUndefined();
 expect(done.players[0]!.clues).toBe(payment === "physical" ? 0 : 1);
 expect(done.privateState.silverKey!.discountUsedRound).toBe(payment === "discount" ? 1 : undefined);
 expect(done.otherWorldDiscardIds).toEqual([card]);
});
