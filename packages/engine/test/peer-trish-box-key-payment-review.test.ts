import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each(["allow", "decline"])("resolves peer Trish Gate Box consent and Key discount after consent %s", answer => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", card = "encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.artifactIds = [box]; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 expect(start.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.will + 1);
 const request = good(choose(start, "host", ["trish-key:0:1"])); expect(request.pendingDecision!.playerId).toBe("guest"); expect(request.players[0]!.clues).toBe(1);
 expect(choose(request, "host", ["allow"]).ok).toBe(false);
 const reply = good(choose(request, "guest", [answer])); const rolled = good(choose(reply, "host", [answer === "allow" ? "trish-key:0:1" : "silver-key-discount:0"], pass));
 expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]); expect(rolled.players[0]!.clues).toBe(1); expect(rolled.privateState.silverKey!.discountUsedRound).toBe(1); expect(reply.privateState.silverKey!.discountUsedRound).toBeUndefined();
 const strength = good(choose(rolled, "host", [], pass)); expect(strength.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.strength + 1);
 const done = good(choose(strength, "host", [], pass)); expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.players[1]!.clues).toBe(0);
});

it.each(["statue", "third-box"])("rejects unsupported %s at encounter start", field => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", statue = "artifact_grotesque_statue", card = "encounter_other_world_07";
 state.players[0]!.artifactIds!.push(sword); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.artifactIds = [box]; state.players[1]!.locationId = state.players[0]!.locationId;
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 if (field === "statue") { state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
 else { const third = structuredClone(state.players[1]!); third.id = "third"; third.investigatorId = "jim_culver"; state.players[1]!.artifactIds = []; state.players.push(third); state.privateState.tokenPoolById["held_clues:third"] = []; }
 const before = structuredClone(state); let rolls = 0;
 const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
 expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED"); expect(rolls).toBe(0); expect(state).toEqual(before);
});
