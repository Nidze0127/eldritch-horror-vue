import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each([false, true])("asks peer Trish before spending a physical Clue in Abyss 23 (Statue: %s)", statue => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_23", sword = "artifact_sword_of_saint_jerome";
 if (statue) state.players[0]!.artifactIds!.push("artifact_grotesque_statue");
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && (!statue || id !== "artifact_grotesque_statue"));
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "rome" }]; state.players[0]!.clues = 2; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0", "clue-1"];
 content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"]; state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
 const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: CommandResult) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[]) => good(executeCommand(structuredClone(s), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); const request = choose(start, "host", ["trish-clue:0:1"]);
 expect(request.pendingDecision!.playerId).toBe("guest"); expect(request.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0", "clue-1"]);
 const cmd = { type: "RESOLVE_DECISION" as const, decisionId: request.pendingDecision!.id, selectedOptionIds: ["allow"] };
 expect(executeCommand(request, "host", cmd, content, ctx).ok).toBe(false);
 for (const field of ["checkpoint", "gate", "peer", "clue", "sword", "queue"]) {
  const bad = structuredClone(request);
  if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
  if (field === "gate") bad.activeGateIds = [];
  if (field === "peer") bad.players[1]!.locationId = "rome";
  if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
  if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  const before = structuredClone(bad); expect(executeCommand(bad, "guest", cmd, content, ctx).ok).toBe(false); expect(bad).toEqual(before);
 }
 const approved = choose(request, "guest", ["allow"]); expect(approved.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0", "clue-1"]);
 const rolled = choose(approved, "host", ["trish-clue:0:1"]); expect(rolled.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
 const second = choose(rolled, "host", []); expect(second.activeTest!.skill).toBe("will");
 const again = choose(second, "host", ["trish-key:0:1"]); expect(again.pendingDecision!.playerId).toBe("guest");
 const declined = choose(again, "guest", ["decline"]); const rerolled = choose(declined, "host", ["silver-key-discount:0"]);
 let done = choose(rerolled, "host", []);
 if (statue) { expect(done.pendingDecision!.playerId).toBe("host"); done = choose(done, "host", ["artifact_grotesque_statue"]); }
 expect(done.players[0]!.health).toBe(state.players[0]!.health - 1); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (statue ? 0 : 1));
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("closes the physical Gate on the successful Abyss branch with peer Trish", () => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_23", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"]; state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
 const ctx = { ...spellContext, rollDie: () => 6 }; const good = (r: CommandResult) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 for (let i = 0; i < 2; i++) current = good(executeCommand(structuredClone(current), "host", { type: "RESOLVE_DECISION", decisionId: current.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
 expect(current.players[0]!.skillImprovements.will).toBe(1); expect(current.activeGateIds).toEqual([]); expect(current.privateState.deckOrderById.gates).toContain("gate"); expect(current.otherWorldDiscardIds).toEqual([card]);
});

it("keeps Norman with peer Trish and Sword guarded", () => {
 const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_23";
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 let rolls = 0; const before = structuredClone(state); const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
 expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
