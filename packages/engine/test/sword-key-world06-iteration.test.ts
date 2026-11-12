import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult, type GameState } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

const card = "encounter_other_world_06";
function good(result: CommandResult): GameState { if (!result.ok) throw new Error(result.error.code); return result.state; }
it("closes the Gate then offers Delay for a physical Spell with Silver Key", () => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword); const statue = "artifact_grotesque_statue";
 state.players[0]!.artifactIds!.push(statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
 const deck = state.privateState.deckOrderById["encounter:other_world"]!;
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
 const ctx = { ...spellContext, rollDie: () => 6 };
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const offer = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
 expect(offer.activeGateIds).toEqual([]);
 const done = good(executeCommand(JSON.parse(JSON.stringify(offer)), "host", { type: "RESOLVE_DECISION", decisionId: offer.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, ctx));
 expect(done.players[0]!.delayed).toBe(true);
 expect(done.privateState.spells!.heldByPlayer.host).toEqual([state.privateState.spells!.deck.at(-1)]);
 expect(done.otherWorldDiscardIds).toEqual([card]);
});

function fixture() {
 const f = keyWorldFixture(); const state = f.state; const sword = "artifact_sword_of_saint_jerome"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword); const statue = "artifact_grotesque_statue";
 f.state.players[0]!.artifactIds!.push(statue);
 f.state.privateState.deckOrderById.artifacts = f.state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
 const deck = f.state.privateState.deckOrderById["encounter:other_world"]!;
 f.state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)]; return f;
}
function choose(s: GameState, c: ReturnType<typeof fixture>["content"], options: string[], roll = 6, actor = "host") {
 return executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, c, { ...spellContext, rollDie: () => roll });
}
it.each([false, true])("declines the Spell offer when already delayed=%s", delayed => {
 const {state, content} = fixture(); state.players[0]!.delayed = delayed;
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const offer = good(choose(start, content, []));
 const done = delayed ? offer : good(choose(offer, content, ["skip"]));
 expect(done.players[0]!.delayed).toBe(delayed); expect(done.privateState.spells!.heldByPlayer.host).toEqual([]);
 expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each([6, 1])("resolves failed Lore followed by Will roll %s", roll => {
 const {state, content} = fixture(); const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
 const will = good(choose(start, content, [], roll)); const outcome = good(choose(will, content, [], roll));
 const done = roll === 1 ? good(choose(outcome, content, ["artifact_grotesque_statue:silver-key"])) : outcome;
 expect(done.players[0]!.sanity).toBe(7); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
 if (roll === 1) expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
});
it.each(["gate", "queue", "spell", "checkpoint", "statue"])("rejects corrupt restored %s before the Spell offer", field => {
 const {state, content} = fixture(); const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const offer = good(choose(start, content, []));
 if (field === "gate") offer.activeGateIds = ["gate"];
 if (field === "queue") offer.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
 if (field === "spell") offer.privateState.spells!.deck.pop();
 if (field === "checkpoint") delete offer.privateState.silverKeyEncounter;
 if (field === "statue") offer.players[0]!.artifactIds = offer.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue");
 const before = structuredClone(offer); expect(choose(offer, content, ["accept"]).ok).toBe(false); expect(offer).toEqual(before);
});
it("rejects foreign choice and replay", () => {
 const {state, content} = fixture(); const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const offer = good(choose(start, content, [])); expect(choose(offer, content, ["accept"], 6, "guest").ok).toBe(false);
 const done = good(choose(offer, content, ["accept"]));
 expect(executeCommand(done, "host", {type:"RESOLVE_DECISION", decisionId:offer.pendingDecision!.id, selectedOptionIds:["accept"]}, content, spellContext).ok).toBe(false);
});
it("rolls back failed Spell shuffle and leaves the Delay and Gate checkpoint intact", () => {
 const {state, content} = fixture(); const inv = state.privateState.spells!;
 inv.deck = inv.deck.filter(id => id !== "spell_blessing_of_isis_01" && id !== "spell_blessing_of_isis_02");
 inv.heldByPlayer.host = ["spell_blessing_of_isis_01"]; inv.deck.push("spell_blessing_of_isis_02");
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 })); const offer = good(choose(start, content, []));
 let cursor = 0, calls = 0; const context = { ...spellContext, shuffle: <T>(_items: T[]): T[] => { calls++; cursor++; throw new Error("bad random"); }, checkpoint: () => { const saved = cursor; return { commit() {}, rollback() { cursor = saved; } }; } };
 const before = structuredClone(offer); const result = executeCommand(offer, "host", {type:"RESOLVE_DECISION", decisionId:offer.pendingDecision!.id, selectedOptionIds:["accept"]}, content, context);
 expect(result).toMatchObject({ok:false,error:{code:"SPELL_RANDOM_INPUT_INVALID"}}); expect(calls).toBe(1); expect(cursor).toBe(0); expect(offer).toEqual(before);
});
it.each(["skip", "artifact_grotesque_statue"])("resolves the Statue reaction with %s", option => {
 const {state, content} = fixture();
 content.clues = [{id:"clue-0",locationId:"arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 1}));
 const will = good(choose(start, content, [], 1)); const reaction = good(choose(will, content, [], 1));
 const done = good(choose(reaction, content, [option]));
 expect(done.players[0]!.sanity).toBe(option === "skip" ? 4 : 7);
 expect(done.players[0]!.clues).toBe(option === "skip" ? 1 : 0);
 expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
 if (option !== "skip") expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
});


it("supports Sword and Key without Statue", () => {
 const {state, content} = fixture(); state.players[0]!.artifactIds = state.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts!.push("artifact_grotesque_statue");
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 6})); const offer = good(choose(start, content, []));
 expect(offer.privateState.deckOrderById.gates).toContain("gate"); const done = good(choose(offer, content, ["accept"])); expect(done.privateState.spells!.heldByPlayer.host).toHaveLength(1);
});
it.each(["tree", "duplicate", "foreign", "norman", "self-trish", "peer-trish"])("rejects unsupported %s before drawing", field => {
 const {state, content} = fixture(); const sword = "artifact_sword_of_saint_jerome";
 if (field === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? {...c, sections: {initial: {kind:"effects", effects:[]}}} : c);
 if (field === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
 if (field === "foreign") { state.players[0]!.artifactIds = state.players[0]!.artifactIds!.filter(id => id !== sword); state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = [sword]; }
 if (field === "norman") state.players[0]!.investigatorId = "norman_withers";
 if (field === "self-trish") state.players[0]!.investigatorId = "trish_scarborough";
 if (field === "peer-trish") {state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.investigatorId = "trish_scarborough";}
 const before = structuredClone(state); let rolls = 0; expect(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => {rolls++; return 6;}}).ok).toBe(false); expect(state).toEqual(before); expect(rolls).toBe(0);
});
it.each(["missing", "duplicate"])("rejects %s Sword at the restored Spell choice", field => {
 const {state, content} = fixture(); const sword = "artifact_sword_of_saint_jerome"; const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 6})); const offer = good(choose(start, content, []));
 if (field === "missing") offer.players[0]!.artifactIds = offer.players[0]!.artifactIds!.filter(id => id !== sword); else offer.privateState.deckOrderById.artifacts!.push(sword);
 const before = structuredClone(offer); expect(choose(offer, content, ["accept"]).ok).toBe(false); expect(offer).toEqual(before);
});
