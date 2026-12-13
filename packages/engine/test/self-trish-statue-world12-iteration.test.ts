import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("charges a physical Clue for Statue after self Trish uses the Key discount in Lost Carcosa", () => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_12";
 state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 state.players[0]!.investigatorId = "trish_scarborough";
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const rolled = choose(first, "host", ["trish-key:0:1"]);
 expect(rolled.privateState.silverKey!.discountUsedRound).toBe(state.turnNumber);
 const delay = choose(rolled, "host", []);
 const reaction = choose(delay, "host", ["skip"]);
 expect(reaction.pendingDecision!.optionIds).toContain(statue);
 expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
 for (const mutate of [
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
  (s: typeof state) => { s.activeGateIds = []; },
  (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== statue); },
 ]) {
  const bad = structuredClone(reaction); mutate(bad); const before = structuredClone(bad);
  expect(executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: [statue] }, content, ctx).ok).toBe(false);
  expect(bad).toEqual(before);
 }
 expect(executeCommand(reaction, "guest", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [statue] }, content, ctx).ok).toBe(false);
 const done = choose(reaction, "host", [statue]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
 expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

