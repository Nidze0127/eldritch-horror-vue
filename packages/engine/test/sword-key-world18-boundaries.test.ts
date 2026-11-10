import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
const sword = "artifact_sword_of_saint_jerome", key = "artifact_the_silver_key", card = "encounter_other_world_18";
function setup() {
 const fixture = keyWorldFixture(); const state = fixture.state, content = structuredClone(fixture.content);
 content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 return { state, content };
}
it.each(["foreign", "extra", "duplicate", "tree", "trish", "norman"])("rejects %s at draw without rolling", field => {
 const { state, content } = setup();
 if (field === "foreign") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_grotesque_statue"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
 if (field === "extra") { state.players[0]!.artifactIds!.push("artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
 if (field === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
 if (field === "tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
 if (field === "trish") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.investigatorId = "trish_scarborough"; }
 if (field === "norman") state.players[0]!.investigatorId = "norman_withers";
 const before = structuredClone(state); let rolls = 0;
 expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
 expect(rolls).toBe(0); expect(state).toEqual(before);
});
it("rolls back failed recycle and retries Key payment", () => {
 const { state, content } = setup(); state.artifactDiscardIds = [...state.privateState.deckOrderById.artifacts!]; state.privateState.deckOrderById.artifacts = [];
 const ctx = { ...spellContext, rollDie: () => 1 }; const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
 const offer = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!offer.ok) throw new Error(offer.error.code);
 const cmd = { type: "RESOLVE_DECISION" as const, decisionId: offer.state.pendingDecision!.id, selectedOptionIds: [key] }, before = structuredClone(offer.state);
 expect(executeCommand(offer.state, "host", cmd, content, { ...ctx, shuffle: () => { throw new Error("failed"); } }).ok).toBe(false); expect(offer.state).toEqual(before);
 const result = executeCommand(offer.state, "host", cmd, content, ctx); if (!result.ok) throw new Error(result.error.code);
 expect(result.state.privateState.deckOrderById.artifacts).toContain(key); expect(result.state.activeGateIds).toEqual([]);
});
it.each(["success", "failure", "skip"])("resolves %s branch", branch => {
 const { state, content } = setup(); const pass = { ...spellContext, rollDie: () => 6 }, fail = { ...spellContext, rollDie: () => 1 };
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, branch === "skip" ? fail : pass); if (!start.ok) throw new Error(start.error.code);
 const next = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, branch === "failure" ? fail : pass); if (!next.ok) throw new Error(next.error.code);
 const done = executeCommand(next.state, "host", { type: "RESOLVE_DECISION", decisionId: next.state.pendingDecision!.id, selectedOptionIds: branch === "skip" ? ["skip"] : [] }, content, pass); if (!done.ok) throw new Error(done.error.code);
 expect(done.state.activeGateIds).toEqual(branch === "success" ? [] : ["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
 if (branch === "skip") { expect(done.state.players[0]!.conditionIds).toContain("condition_injury_01"); expect(done.state.privateState.tokenPoolById["condition:injury"]).toEqual([]); }
 expect(done.state.players[0]!.health).toBe(state.players[0]!.health - (branch === "skip" ? 1 : 0)); expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - (branch === "failure" ? 1 : 0));
});
it("conserves a physical Clue when using the Key discount and paying with Sword", () => {
 const { state, content } = setup(); content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 }; const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
 const choose = (s: typeof state, option: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option }, content, ctx);
 const rolled = choose(start.state, ["silver-key-discount:0"]); if (!rolled.ok) throw new Error(rolled.error.code);
 const bad = structuredClone(rolled.state); bad.privateState.tokenPoolById["held_clues:host"] = []; expect(choose(bad, []).ok).toBe(false);
 const offer = choose(rolled.state, []); if (!offer.ok) throw new Error(offer.error.code); const done = choose(offer.state, [sword]); if (!done.ok) throw new Error(done.error.code);
 expect(done.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]); expect(done.state.privateState.silverKey!.discountUsedRound).toBe(state.turnNumber); expect(done.state.activeGateIds).toEqual([]);
});
