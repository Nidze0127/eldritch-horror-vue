import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
it.each(["gate", "clue", "statue", "peer", "checkpoint"])("rejects %s tampering at consent and Statue reaction", field => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_14";
 state.players[0]!.artifactIds!.push(sword, statue); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const run = (s: typeof state, player: string, selectedOptionIds: string[]) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
 const test = good(run(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)), "host", ["skip"]));
 const consent = good(run(test, "host", ["trish-key:0:1"]));
 const approved = good(run(consent, "guest", ["decline"]));
 const rerolled = good(run(approved, "host", ["silver-key-discount:0"]));
 const reaction = good(run(rerolled, "host", []));
 expect(reaction.pendingDecision!.optionIds).toContain(statue); expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:silver-key`);
 for (const [original, player, selection] of [[consent,"guest","allow"], [reaction,"host",statue]] as const) {
  const changed = structuredClone(original);
  if (field === "gate") changed.activeGateIds = [];
  if (field === "clue") changed.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "statue") changed.players[0]!.artifactIds = changed.players[0]!.artifactIds!.filter(id => id !== statue);
  if (field === "peer") changed.players[1]!.locationId = "rome";
  if (field === "checkpoint") delete changed.privateState.silverKeyEncounter;
  const before = structuredClone(changed); expect(run(changed, player, [selection]).ok).toBe(false); expect(changed).toEqual(before);
 }
 const done = good(run(reaction, "host", [statue])); expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0"); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
});
