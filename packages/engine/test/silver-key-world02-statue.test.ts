import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("allows the Statue to prevent all six Sanity lost in The Future", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_02";
  state.players[0]!.artifactIds!.push(statue);
  state.players[0]!.sanity = 6;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const will = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const lore = good(run(will, []));
  const reaction = good(run(lore, []));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] };
  expect(executeCommand(structuredClone(reaction), "guest", command, content, ctx).ok).toBe(false);
  const corrupt = structuredClone(reaction);
  corrupt.pendingLocationEncounter!.queue = [];
  expect(run(corrupt, [`${statue}:silver-key`]).ok).toBe(false);
  const done = good(run(reaction, [`${statue}:silver-key`]));
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
  expect(done.players[0]!.sanity).toBe(6);
  expect(done.pendingDefeat).toBeUndefined();
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});


it("closes the original Gate and gains two physical Clues on success", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  const will = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const observation = good(run(will));
  expect(observation.activeGateIds).toEqual([]);
  expect(observation.privateState.deckOrderById.gates).toContain("gate");
  const done = good(run(observation));
  expect(done.players[0]!.clues).toBe(state.players[0]!.clues + 2);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_02"]);
});
